import { crc32 } from "node:zlib";
import * as v from "valibot";
import { expect, test } from "vitest";
import { OnePassword } from "~/models";
import { convertBitwardenExport } from "./convert-bitwarden-export";

test("converts an unencrypted export to a ZIP containing 1PUX data", async function () {
  const { archive, fileName, itemCount } = await convertBitwardenExport(
    JSON.stringify({
      encrypted: false,
      folders: [],
      items: [
        {
          archivedDate: "2025-01-03T00:00:00.000Z",
          creationDate: "2025-01-01T00:00:00.000Z",
          favorite: true,
          fields: [{ name: "復旧コード", type: 1, value: "fake-code" }],
          login: {
            password: "fake-password",
            totp: "otpauth://totp/Example?secret=TEST",
            uris: [{ uri: "https://example.com" }, { uri: "https://example.net" }],
            username: "user@example.com",
          },
          name: "ログイン",
          notes: "メモ",
          passwordHistory: [{ lastUsedDate: "2024-12-31T00:00:00.000Z", password: "old-password" }],
          revisionDate: "2025-01-02T00:00:00.000Z",
          type: 1,
        },
        { name: "メモ", notes: "内容", secureNote: { type: 0 }, type: 2 },
        {
          card: { cardholderName: "Example", code: "123", expMonth: "4", expYear: "2030" },
          name: "カード",
          type: 3,
        },
        {
          identity: { address1: "Line 1", address2: "Line 2", firstName: "Example" },
          name: "個人情報",
          type: 4,
        },
      ],
    }),
  );

  expect(itemCount).toBe(4);

  const entries = await readZip(archive);
  expect(Object.keys(entries)).toEqual(["export.attributes", "export.data", "files/"]);
  expect(entries["files/"]).toBe("");
  const attributes: unknown = JSON.parse(entries["export.attributes"]!);
  const data = v.parse(OnePassword.ExportDataSchema(), JSON.parse(entries["export.data"]!));
  expect(v.is(OnePassword.ExportAttributesSchema(), attributes)).toBe(true);
  expect(attributes).toEqual({
    description: "1Password Unencrypted Export",
    timestamp: expect.any(Number),
    version: 3,
  });
  expect(fileName).toBe(`${data.accounts[0]!.attrs.uuid}.1pux`);
  expect(data).toMatchObject({
    accounts: [
      {
        attrs: { uuid: expect.stringMatching(/^[A-Z2-7]{26}$/) },
        vaults: [
          {
            items: [
              {
                categoryUuid: "001",
                createdAt: 1735689600,
                details: {
                  loginFields: [
                    { designation: "username", fieldType: "T", value: "user@example.com" },
                    { designation: "password", fieldType: "P", value: "fake-password" },
                  ],
                  notesPlain: "メモ",
                  passwordHistory: [{ time: 1735603200, value: "old-password" }],
                  sections: [
                    {
                      fields: [
                        { title: "復旧コード", value: { concealed: "fake-code" } },
                        { value: { totp: "otpauth://totp/Example?secret=TEST" } },
                      ],
                    },
                  ],
                },
                favIndex: 1,
                overview: {
                  icons: null,
                  title: "ログイン",
                  url: "https://example.com",
                  urls: [
                    { mode: "default", url: "https://example.com" },
                    { mode: "default", url: "https://example.net" },
                  ],
                  watchtowerExclusions: null,
                },
                state: "archived",
                updatedAt: 1735776000,
                uuid: expect.stringMatching(/^[a-z2-7]{26}$/),
              },
              { categoryUuid: "003", details: { notesPlain: "内容" } },
              {
                categoryUuid: "002",
                details: {
                  sections: [
                    {
                      fields: [
                        { id: "cardholder", value: { string: "Example" } },
                        { id: "cvv", value: { concealed: "123" } },
                        { id: "expiry", value: { monthYear: 203004 } },
                      ],
                    },
                  ],
                },
              },
              {
                categoryUuid: "004",
                details: {
                  sections: [
                    { fields: [{ id: "firstname", value: { string: "Example" } }] },
                    {
                      fields: [{ id: "address", value: { address: { street: "Line 1\nLine 2" } } }],
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
    ],
  });
});

test("accepts an older unencrypted export without a marker and with a single login URI", async function () {
  const { archive, itemCount } = await convertBitwardenExport(
    JSON.stringify({
      items: [{ login: { uri: "https://example.org" }, name: "Example", type: 1 }],
    }),
  );
  expect(itemCount).toBe(1);

  const entries = await readZip(archive);
  expect(JSON.parse(entries["export.data"]!)).toMatchObject({
    accounts: [{ vaults: [{ items: [{ overview: { url: "https://example.org" } }] }] }],
  });
});

test("tags every converted item with the source filename and removes duplicate tags", async function () {
  const sourceFileName = "Bitwarden エクスポート.json";
  const { archive } = await convertBitwardenExport(
    JSON.stringify({
      collections: [{ id: "collection-id", name: sourceFileName }],
      folders: [{ id: "folder-id", name: "フォルダー" }],
      items: [
        {
          collectionIds: ["collection-id"],
          folderId: "folder-id",
          login: {},
          name: "ログイン",
          type: 1,
        },
        { name: "メモ", type: 2 },
      ],
    }),
    sourceFileName,
  );

  const entries = await readZip(archive);
  const data = v.parse(OnePassword.ExportDataSchema(), JSON.parse(entries["export.data"]!));
  const items = data.accounts[0]!.vaults[0]!.items;
  expect(items.map(({ overview }) => overview.tags)).toEqual([
    ["フォルダー", sourceFileName],
    [sourceFileName],
  ]);
});

test("writes Bitwarden custom fields to item sections and reserves web form fields for login credentials", async function () {
  const { archive } = await convertBitwardenExport(
    JSON.stringify({
      items: [
        {
          fields: [
            { name: "アカウント番号", type: 0, value: "0012" },
            { name: "PIN", type: 1, value: "0000" },
            { name: "チェックボックス", type: 2, value: "false" },
            { linkedId: 101, name: "リンク済みパスワード", type: 3, value: null },
            { name: "未入力の欄", type: 0, value: null },
          ],
          login: { password: "test-password", username: "example" },
          name: "ログイン",
          type: 1,
        },
      ],
    }),
  );

  const entries = await readZip(archive);
  const data = v.parse(OnePassword.ExportDataSchema(), JSON.parse(entries["export.data"]!));
  const { loginFields, sections } = data.accounts[0]!.vaults[0]!.items[0]!.details;

  expect(loginFields).toMatchObject([
    { designation: "username", value: "example" },
    { designation: "password", value: "test-password" },
  ]);
  expect(sections).toMatchObject([
    {
      fields: [
        { title: "アカウント番号", value: { string: "0012" } },
        { guarded: true, title: "PIN", value: { concealed: "0000" } },
        { title: "チェックボックス", value: { string: "false" } },
        { guarded: true, title: "リンク済みパスワード", value: { concealed: "test-password" } },
        { title: "未入力の欄", value: { string: "" } },
      ],
    },
  ]);
});

test("preserves compatible values and reports unavailable data", async function () {
  const { archive, itemCount, notices, trashedItemCount } = await convertBitwardenExport(
    JSON.stringify({
      collections: [{ id: "collection-id", name: "コレクション" }],
      folders: [{ id: "folder-id", name: "フォルダー" }],
      items: [
        {
          attachments: [{ fileName: "photo.png" }],
          collectionIds: ["collection-id", "collection-id"],
          fields: [
            { linkedId: 101, name: "linked", type: 3 },
            { name: "checkbox", type: 2, value: "true" },
          ],
          folderId: "folder-id",
          login: {
            fido2Credentials: [{ rpId: "example.org" }],
            password: "test-password",
            uris: [
              { uri: "https://example.org" },
              { match: 4, uri: "^https://login.example.org/$" },
              { match: 5, uri: "https://never.example.org" },
            ],
          },
          name: "ログイン",
          notes: "元のメモ",
          reprompt: 1,
          type: 1,
        },
        { deletedDate: "2025-01-03T00:00:00.000Z", name: "削除済み", type: 2 },
      ],
    }),
  );

  expect(itemCount).toBe(1);
  expect(trashedItemCount).toBe(1);
  expect(notices).toEqual([{ name: "ログイン", reasons: ["パスキー", "添付ファイル"] }]);

  const entries = await readZip(archive);
  expect(JSON.parse(entries["export.data"]!)).toMatchObject({
    accounts: [
      {
        vaults: [
          {
            items: [
              {
                details: {
                  notesPlain:
                    "元のメモ\n\nBitwarden でマスターパスワードの再入力が設定されていました。",
                  sections: [
                    {
                      fields: [
                        { title: "linked", value: { concealed: "test-password" } },
                        { title: "checkbox", value: { string: "true" } },
                        {
                          title: expect.stringContaining("正規表現"),
                          value: { string: "^https://login.example.org/$" },
                        },
                        {
                          title: expect.stringContaining("一致しない"),
                          value: { string: "https://never.example.org" },
                        },
                      ],
                    },
                  ],
                },
                overview: {
                  tags: ["フォルダー", "コレクション"],
                  urls: [{ url: "https://example.org" }],
                },
              },
            ],
          },
        ],
      },
    ],
  });
});

test.each([
  ["{", /JSON ファイル/],
  ['{"encrypted":true,"items":[]}', /暗号化なし/],
  ['{"items":"invalid"}', /items/],
  ['{"items":[{"name":"unsupported","type":99}]}', /items\.0\.type/],
  ['{"items":[{"name":"login","type":1,"login":{"password":42}}]}', /items\.0\.login\.password/],
])("rejects invalid input %s", async function (json, message) {
  await expect(convertBitwardenExport(json)).rejects.toThrow(message);
});

async function readZip(archive: Blob) {
  const bytes = Buffer.from(await archive.arrayBuffer());
  const end = bytes.length - 22;
  expect(bytes.readUInt32LE(end)).toBe(0x06054b50);

  const count = bytes.readUInt16LE(end + 10);
  let central = bytes.readUInt32LE(end + 16);
  const entries: Record<string, string> = {};

  for (let index = 0; index < count; index++) {
    expect(bytes.readUInt32LE(central)).toBe(0x02014b50);
    const checksum = bytes.readUInt32LE(central + 16);
    const size = bytes.readUInt32LE(central + 24);
    const nameSize = bytes.readUInt16LE(central + 28);
    const local = bytes.readUInt32LE(central + 42);
    const filename = bytes.toString("utf8", central + 46, central + 46 + nameSize);
    expect(bytes.readUInt32LE(local)).toBe(0x04034b50);
    expect(bytes.readUInt16LE(local + 8)).toBe(0);
    expect(bytes.readUInt16LE(local + 26)).toBe(nameSize);
    expect(bytes.toString("utf8", local + 30, local + 30 + nameSize)).toBe(filename);

    const data = bytes.subarray(local + 30 + nameSize, local + 30 + nameSize + size);
    expect(crc32(data)).toBe(checksum);
    entries[filename] = data.toString("utf8");
    central += 46 + nameSize;
  }

  expect(central).toBe(end);
  return entries;
}
