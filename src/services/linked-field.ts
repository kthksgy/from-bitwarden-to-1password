import type { Bitwarden } from "~/models";

export function getLinkedField(item: Bitwarden.Item, id: number | null | undefined) {
  if (id == null) {
    return undefined;
  }

  if (item.type === 1) {
    if (id === 100) {
      return { concealed: false, value: item.login.username };
    }
    if (id === 101) {
      return { concealed: true, value: item.login.password };
    }
  }

  // Bitwarden assigns contiguous linked field IDs starting at 300 for cards and 400 for identities.
  if (item.type === 3) {
    const { brand, cardholderName, code, expMonth, expYear, number } = item.card;
    const values = [cardholderName, expMonth, expYear, code, brand, number];
    if (id >= 300 && id < 300 + values.length) {
      return { concealed: id === 303 || id === 305, value: values[id - 300] };
    }
  }

  if (item.type === 4) {
    const identity = item.identity;
    const values = [
      identity.title,
      identity.middleName,
      identity.address1,
      identity.address2,
      identity.address3,
      identity.city,
      identity.state,
      identity.postalCode,
      identity.country,
      identity.company,
      identity.email,
      identity.phone,
      identity.ssn,
      identity.username,
      identity.passportNumber,
      identity.licenseNumber,
      identity.firstName,
      identity.lastName,
      [identity.firstName, identity.middleName, identity.lastName].filter(Boolean).join(" "),
    ];
    if (id >= 400 && id < 400 + values.length) {
      return { concealed: id === 412, value: values[id - 400] };
    }
  }

  return undefined;
}
