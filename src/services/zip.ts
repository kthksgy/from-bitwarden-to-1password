// PKWARE APPNOTE sections 4.3.7, 4.3.12, and 4.3.16 describe these little-endian records.
const crcTable = Uint32Array.from({ length: 256 }, function (_, value) {
  for (let bit = 0; bit < 8; bit++) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value;
});

export function createZip(entries: Readonly<Record<string, string | null>>): Blob {
  const encoder = new TextEncoder();
  const localRecords: BlobPart[] = [];
  const centralRecords: Uint8Array<ArrayBuffer>[] = [];
  let centralSize = 0;
  let localSize = 0;

  for (const [name, text] of Object.entries(entries)) {
    const filename = encoder.encode(name);
    const data = encoder.encode(text ?? "");
    const checksum = crc32(data);
    const local = new Uint8Array(30 + filename.length);
    const central = new Uint8Array(46 + filename.length);

    const localHeader = new DataView(local.buffer);
    localHeader.setUint32(0, 0x04034b50, true);
    writeEntryHeader(localHeader, 4, filename.length, data.length, checksum);
    local.set(filename, 30);

    const centralHeader = new DataView(central.buffer);
    centralHeader.setUint32(0, 0x02014b50, true);
    centralHeader.setUint16(4, 20, true);
    writeEntryHeader(centralHeader, 6, filename.length, data.length, checksum);
    centralHeader.setUint32(38, text === null ? 0x10 : 0, true);
    centralHeader.setUint32(42, localSize, true);
    central.set(filename, 46);

    localRecords.push(local, data);
    centralRecords.push(central);
    localSize += local.length + data.length;
    centralSize += central.length;
  }

  if (centralRecords.length >= 0xffff || localSize + centralSize + 22 >= 0xffffffff) {
    throw new Error("ファイルが大きすぎて 1PUX に変換できません。");
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, centralRecords.length, true);
  end.setUint16(10, centralRecords.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, localSize, true);

  return new Blob([...localRecords, ...centralRecords, end.buffer], { type: "application/zip" });
}

function crc32(data: Uint8Array): number {
  let checksum = 0xffffffff;
  for (const byte of data) {
    checksum = crcTable[(checksum ^ byte) & 0xff]! ^ (checksum >>> 8);
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function writeEntryHeader(
  header: DataView,
  offset: number,
  filenameLength: number,
  dataLength: number,
  checksum: number,
) {
  header.setUint16(offset, 20, true);
  header.setUint16(offset + 2, 0x0800, true); // UTF-8 filenames.
  header.setUint16(offset + 8, 0x0021, true); // DOS date, 1980-01-01.
  header.setUint32(offset + 10, checksum, true);
  header.setUint32(offset + 14, dataLength, true);
  header.setUint32(offset + 18, dataLength, true);
  header.setUint16(offset + 22, filenameLength, true);
}
