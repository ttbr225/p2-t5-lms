// Temporary bridge while the shared login module is being built.
// Keep credentials in memory and clear them when the page is reloaded.
let authorization: string | undefined;

export function setModule4Credentials(email: string, password: string) {
  const bytes = new TextEncoder().encode(`${email}:${password}`);
  authorization = `Basic ${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))}`;
}

export function module4Authorization() {
  return authorization;
}
