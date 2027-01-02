import Link from "next/link";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { listFeatures } from "@/lib/features";
import { listHref } from "@/lib/format";
import { remembered } from "@/lib/remembered";

// すべての画面に出すので、覚えておく。取れなくても画面は止めない。
const categories = remembered("ways-categories", async () => (await api().catalog.listCategories({})).categories.filter((c) => !c.parentId).map(({ id, name }) => ({ id, name })), [], 60_000);
const hasFeatures = remembered("ways-features", async () => (await listFeatures(1)).length > 0, false, 60_000);

/** 上の帯の下の、特集とカテゴリへの入口。子のカテゴリは、親を開いた先で選ぶ。 */
export async function Ways() {
  await connection();
  const [list, features] = await Promise.all([categories(), hasFeatures()]);
  return (
    <>
      {features && <Link href="/features">特集</Link>}
      {list.map((c) => <Link key={c.id} href={listHref({ category: c.id })}>{c.name}</Link>)}
    </>
  );
}
