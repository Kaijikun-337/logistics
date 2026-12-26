import { Join } from "./join";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <Join error={!!(await searchParams).error} />;
}
