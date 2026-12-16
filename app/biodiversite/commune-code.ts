import { DEFAULT_COMMUNE_CODE } from "@/content/biodiversity";

// "?commune=a&commune=b" gives an array: only the first value is used.
export function getCommuneCode(param: string | string[] | undefined) {
  const code = Array.isArray(param) ? param[0] : param;
  return code || DEFAULT_COMMUNE_CODE;
}
