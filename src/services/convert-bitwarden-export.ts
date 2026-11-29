import * as v from "valibot";
import { Bitwarden, type OnePassword } from "~/models";
import { getLinkedField } from "./linked-field";
import { convertSshKey } from "./ssh-key";
import { createZip } from "./zip";

type Text = string | null | undefined;

const uriMatchLabels = ["ドメイン", "ホスト", "前方一致", "完全一致", "正規表現", "一致しない"];

export async function convertBitwardenExport(json: string, sourceFileName?: string) {
  let input: unknown;
  try {
    input = JSON.parse(json);
  } catch {
    throw new Error("JSON ファイルを読み取れませんでした。");
  }

  const bitwardenExportSchema = Bitwarden.ExportSchema();
  const result = v.safeParse(bitwardenExportSchema, input, { abortEarly: true });
  if (!result.success) {
    const path = v.getDotPath(result.issues[0]);
    if (path === "encrypted" && result.issues[0].input === true) {
      throw new Error("Bitwarden から暗号化なしの JSON 形式でエクスポートしてください。");
    }
    const location = path ? `（${path}）` : "";
    throw new Error(`Bitwarden のエクスポート形式に一致しません${location}。`);
  }

  const { collections, folders, items: sourceItems } = result.output;
  const folderNames = new Map(folders.map(({ id, name }) => [id, name]));
  const collectionNames = new Map(collections.map(({ id, name }) => [id, name]));
  const createdAt = Math.floor(Date.now() / 1000);
  const activeItems = sourceItems.filter((item) => !item.deletedDate);
  const convertedItems = await Promise.all(
    activeItems.map(function (item) {
      const tags = [
        item.folderId ? folderNames.get(item.folderId) : undefined,
        ...item.collectionIds.map((id) => collectionNames.get(id)),
        sourceFileName,
      ].filter((tag): tag is string => Boolean(tag));
      return convertItem(item, createdAt, [...new Set(tags)]);
    }),
  );
  const items = convertedItems.map(({ item }) => item);
  const notices = convertedItems.flatMap(({ notice }) => (notice ? [notice] : []));
  const account = {
    attrs: {
      accountName: "Bitwarden",
      avatar: "",
      domain: "https://my.1password.com/",
      email: "",
      name: "Bitwarden",
      uuid: createUuid().toUpperCase(),
    },
    vaults: [
      {
        attrs: { avatar: "", desc: "", name: "Bitwarden", type: "P", uuid: createUuid() },
        items,
      },
    ],
  };

  return {
    archive: createZip({
      "export.attributes": JSON.stringify({
        description: "1Password Unencrypted Export",
        timestamp: createdAt,
        version: 3,
      } satisfies OnePassword.ExportAttributes),
      "export.data": JSON.stringify({ accounts: [account] } satisfies OnePassword.ExportData),
      "files/": null,
    }),
    fileName: `${account.attrs.uuid}.1pux`,
    itemCount: items.length,
    notices,
    trashedItemCount: sourceItems.length - items.length,
  };
}

function convertCard(card: Bitwarden.Card): OnePassword.Section[] {
  const { brand, cardholderName, code, expMonth, expYear, number } = card;
  const expiry = getCardExpiry(expMonth, expYear);
  const fields = [
    createTextField("cardholder", "cardholder name", cardholderName),
    createField("type", "type", brand ? { creditCardType: brand.toLowerCase() } : undefined),
    createField("ccnum", "number", number ? { creditCardNumber: number } : undefined),
    createField("cvv", "verification number", code ? { concealed: code } : undefined),
    createField("expiry", "expiry date", expiry ? { monthYear: expiry } : undefined),
    createTextField(createUuid(), "expiration month", expiry ? undefined : expMonth),
    createTextField(createUuid(), "expiration year", expiry ? undefined : expYear),
  ].filter((field) => field !== undefined);

  return [{ fields, title: "" }];
}

function convertIdentity(identity: Bitwarden.Identity): OnePassword.Section[] {
  const address = {
    city: identity.city ?? "",
    country: identity.country ?? "",
    state: identity.state ?? "",
    street: [identity.address1, identity.address2, identity.address3].filter(Boolean).join("\n"),
    zip: identity.postalCode ?? "",
  };

  return [
    {
      fields: [
        createTextField("firstname", "first name", identity.firstName),
        createTextField("initial", "initial", identity.middleName),
        createTextField("lastname", "last name", identity.lastName),
        createTextField("company", "company", identity.company),
        createTextField(createUuid(), "title", identity.title),
      ].filter((field) => field !== undefined),
      name: "name",
      title: "Identification",
    },
    {
      fields: [
        createField(
          "address",
          "address",
          Object.values(address).some(Boolean) ? { address } : undefined,
        ),
        createField(
          "defphone",
          "default phone",
          identity.phone ? { phone: identity.phone } : undefined,
        ),
      ].filter((field) => field !== undefined),
      name: "address",
      title: "Address",
    },
    {
      fields: [
        createTextField("username", "username", identity.username),
        createTextField("email", "email", identity.email),
      ].filter((field) => field !== undefined),
      name: "internet",
      title: "Internet Details",
    },
    {
      fields: [
        createTextField(createUuid(), "driver's license number", identity.licenseNumber),
        createTextField(createUuid(), "passport number", identity.passportNumber),
        createField(
          createUuid(),
          "social security number",
          identity.ssn ? { concealed: identity.ssn } : undefined,
        ),
      ].filter((field) => field !== undefined),
      name: `Section_${createUuid()}`,
      title: "Bitwarden",
    },
  ];
}

async function convertItem(item: Bitwarden.Item, convertedAt: number, tags: string[]) {
  const login = item.type === 1 ? item.login : undefined;
  const loginFields = [
    createLoginField("username", login?.username),
    createLoginField("password", login?.password),
  ].filter((field) => field !== undefined);
  const reasons: string[] = [];
  if (login?.fido2Credentials.length) {
    reasons.push("パスキー");
  }
  if (item.attachments.length) {
    reasons.push("添付ファイル");
  }

  const customFields: OnePassword.Field[] = [];
  for (const field of item.fields) {
    let concealed = field.type === 1;
    let value = field.value ?? "";
    if (field.type === 3) {
      const linkedField = getLinkedField(item, field.linkedId);
      if (!linkedField) {
        reasons.push("参照先が不明なリンク済みカスタムフィールド");
      }
      // If a linked value is missing, keep the field with an empty value.
      concealed = linkedField?.concealed ?? true;
      value = linkedField ? (linkedField.value ?? "") : value;
    }
    customFields.push(
      createField(
        createUuid(),
        field.name ?? "",
        concealed ? { concealed: value } : { string: value },
      ),
    );
  }

  const urls: OnePassword.Url[] = [];
  for (const { match, uri } of login?.uris.length
    ? login.uris
    : [{ match: null, uri: login?.uri }]) {
    if (!uri) {
      continue;
    }
    if (match == null || match === 0) {
      urls.push({ label: "", mode: "default", url: uri });
    } else {
      customFields.push(
        createField(createUuid(), `URI（Bitwarden の一致ルール: ${uriMatchLabels[match]}）`, {
          string: uri,
        }),
      );
    }
  }

  const sshKey = item.type === 5 ? await convertSshKey(item.sshKey) : undefined;
  const sections = getSections(item);
  if (sshKey) {
    sections.push({
      fields: [createField("private_key", "private key", { sshKey })],
      hideAddAnotherField: true,
      title: "SSH Key Section",
    });
  }
  const totp = login?.totp;
  if (totp) {
    customFields.push(createField(`TOTP_${createUuid()}`, "one-time password", { totp }));
  }
  if (customFields.length) {
    sections.push({
      fields: customFields,
      name: `Section_${createUuid()}`,
      title: "",
    });
  }

  const notes = item.reprompt
    ? [item.notes, "Bitwarden でマスターパスワードの再入力が設定されていました。"]
        .filter(Boolean)
        .join("\n\n")
    : (item.notes ?? "");

  return {
    item: {
      categoryUuid: getCategoryUuid(item),
      createdAt: toUnixSeconds(item.creationDate ?? item.revisionDate) ?? convertedAt,
      details: {
        loginFields,
        notesPlain: notes,
        passwordHistory: item.passwordHistory.map(function ({ lastUsedDate, password }) {
          return { time: Math.floor(Date.parse(lastUsedDate) / 1000), value: password };
        }),
        sections: sections.filter((section) => section.fields.length > 0),
      },
      favIndex: item.favorite ? 1 : 0,
      overview: {
        icons: null,
        subtitle: sshKey?.metadata.fingerprint ?? login?.username ?? "",
        tags,
        title: item.name,
        url: urls[0]?.url ?? "",
        urls,
        watchtowerExclusions: null,
      },
      state: item.archivedDate ? "archived" : "active",
      updatedAt: toUnixSeconds(item.revisionDate ?? item.creationDate) ?? convertedAt,
      uuid: createUuid(),
    } satisfies OnePassword.Item,
    notice: reasons.length ? { name: item.name, reasons: [...new Set(reasons)] } : undefined,
  };
}

function createDateField(id: string, title: string, value: Text) {
  const date = toUnixSeconds(value);
  return date === undefined ? createTextField(id, title, value) : createField(id, title, { date });
}

function createField(id: string, title: string, value: OnePassword.FieldValue): OnePassword.Field;
function createField(
  id: string,
  title: string,
  value: OnePassword.FieldValue | undefined,
): OnePassword.Field | undefined;

function createField(id: string, title: string, value: OnePassword.FieldValue | undefined) {
  if (!value) {
    return undefined;
  }

  const concealed = "concealed" in value;
  return {
    dontGenerate: concealed,
    guarded: concealed || "creditCardNumber" in value || "sshKey" in value || "totp" in value,
    id,
    inputTraits: { capitalization: "default", correction: "default", keyboard: "default" },
    multiline: "string" in value && value.string.includes("\n"),
    title,
    value,
  };
}

function createLoginField(
  designation: OnePassword.LoginField["designation"],
  value: Text,
): OnePassword.LoginField | undefined {
  if (value == null) {
    return undefined;
  }

  return {
    designation,
    fieldType: designation === "password" ? "P" : "T",
    id: "",
    name: designation,
    value,
  };
}

function createTextField(id: string, title: string, value: Text) {
  return createField(id, title, value == null ? undefined : { string: value });
}

function createUuid(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let bits = 0;
  let buffer = 0;
  let uuid = "";
  for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      uuid += alphabet.charAt((buffer >>> bits) & 31);
    }
  }
  return uuid + alphabet.charAt((buffer << (5 - bits)) & 31);
}

function getCardExpiry(month: Text, year: Text) {
  if (!month || !year || !/^(?:0?[1-9]|1[0-2])$/.test(month) || !/^[1-9]\d{3}$/.test(year)) {
    return undefined;
  }

  return Number(year) * 100 + Number(month);
}

function getCategoryUuid(item: Bitwarden.Item) {
  switch (item.type) {
    case 1:
      return "001";
    case 2:
      return "003";
    case 3:
      return "002";
    case 4:
      return "004";
    case 5:
      return "114";
    case 6:
      return "101";
    case 7:
      return "103";
    case 8:
      return "106";
    default:
      return item satisfies never;
  }
}

function getSections(item: Bitwarden.Item): OnePassword.Section[] {
  switch (item.type) {
    case 1:
    case 2:
    case 5:
      return [];
    case 3:
      return convertCard(item.card);
    case 4:
      return convertIdentity(item.identity);
    case 6: {
      const account = item.bankAccount;
      const fields = [
        createTextField("bankName", "bank name", account.bankName),
        createTextField("owner", "name on account", account.nameOnAccount),
        createTextField("accountType", "type", account.accountType),
        createTextField("routingNo", "routing number", account.routingNumber),
        createTextField("accountNo", "account number", account.accountNumber),
        createTextField("swift", "SWIFT", account.swiftCode),
        createTextField("iban", "IBAN", account.iban),
        createField("telephonePin", "PIN", account.pin ? { concealed: account.pin } : undefined),
        createTextField(createUuid(), "branch number", account.branchNumber),
        createField(
          "branchPhone",
          "phone",
          account.bankContactPhone ? { phone: account.bankContactPhone } : undefined,
        ),
      ];
      return [{ fields: fields.filter((field) => field !== undefined), title: "" }];
    }
    case 7: {
      const license = item.driversLicense;
      const fields = [
        createTextField(
          "fullname",
          "full name",
          [license.firstName, license.middleName, license.lastName].filter(Boolean).join(" ") ||
            undefined,
        ),
        createTextField("number", "number", license.licenseNumber),
        createTextField("country", "country", license.issuingCountry),
        createTextField("state", "state", license.issuingState),
        createTextField("class", "class", license.licenseClass),
        createDateField("birthdate", "date of birth", license.dateOfBirth),
        createDateField(createUuid(), "issue date", license.issueDate),
        createDateField(createUuid(), "expiration date", license.expirationDate),
        createTextField(createUuid(), "issuing authority", license.issuingAuthority),
      ];
      return [{ fields: fields.filter((field) => field !== undefined), title: "" }];
    }
    case 8: {
      const passport = item.passport;
      const fields = [
        createTextField(
          "fullname",
          "full name",
          [passport.givenName, passport.surname].filter(Boolean).join(" ") || undefined,
        ),
        createTextField("number", "number", passport.passportNumber),
        createTextField("type", "type", passport.passportType),
        createTextField("issuing_country", "issuing country", passport.issuingCountry),
        createTextField("issuing_authority", "issuing authority", passport.issuingAuthority),
        createTextField("nationality", "nationality", passport.nationality),
        createTextField("birthplace", "place of birth", passport.birthPlace),
        createDateField("birthdate", "date of birth", passport.dateOfBirth),
        createDateField("issue_date", "issue date", passport.issueDate),
        createDateField("expiry_date", "expiry date", passport.expirationDate),
        createTextField(
          createUuid(),
          "national identification number",
          passport.nationalIdentificationNumber,
        ),
        createTextField(createUuid(), "sex", passport.sex),
      ];
      return [{ fields: fields.filter((field) => field !== undefined), title: "" }];
    }
    default:
      return item satisfies never;
  }
}

function toUnixSeconds(value: Text) {
  const milliseconds = value ? Date.parse(value) : NaN;
  return Number.isNaN(milliseconds) ? undefined : Math.floor(milliseconds / 1000);
}
