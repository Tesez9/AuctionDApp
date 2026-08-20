import { api } from "./api";
import { IPFS_GATEWAY } from "../config";

export async function uploadToIPFS(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { cid } = await api.uploadFile(formData);
  return cid;
}

export function cidToUrl(cid) {
  if (!cid) return "";
  return `${IPFS_GATEWAY}${cid}`;
}
