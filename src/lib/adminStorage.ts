export class AdminError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function github(path: string, body?: object) {
  const { GITHUB_OWNER, GITHUB_REPO, GITHUB_TOKEN } = process.env;
  const res = await fetch(
    "https://api.github.com/repos/" +
      encodeURIComponent(GITHUB_OWNER!) +
      "/" +
      encodeURIComponent(GITHUB_REPO!) +
      "/contents/" +
      path +
      (body ? "" : "?ref=main"),
    {
      method: body ? "PUT" : "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + GITHUB_TOKEN,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!body && res.status === 404) return null;
  if ([409, 422].includes(res.status))
    throw new AdminError(
      "Dữ liệu đã thay đổi hoặc nhánh main hạn chế ghi. Hãy tải lại.",
      409,
    );
  if (!res.ok)
    throw new AdminError(
      "Không thể truy cập GitHub. Kiểm tra kho và quyền Contents của token.",
      502,
    );
  return res.json();
}
