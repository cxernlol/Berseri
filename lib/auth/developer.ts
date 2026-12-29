export function isDeveloperEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() === "admin@kembangberseri.my.id";
}
