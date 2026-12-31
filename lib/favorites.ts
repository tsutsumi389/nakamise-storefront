import "server-only";
import { CustomerService } from "@nakamise/contracts/customer/v1/customer_service";
import { callerOf, member, mustMember } from "./caller";
import { withShownImages } from "./image-tests";

const as = callerOf(CustomerService);

/** 新しく入れたものが先頭。 */
export async function listFavorites() {
  const { favorites, notice } = await as(await mustMember(), (c, o) => c.listFavorites({}, o));
  return { favorites: await withShownImages(favorites), notice };
}

/** ログインしていなければ false。分からないときも false にして、商品の画面は止めない。 */
export async function isFavorite(productId: string): Promise<boolean> {
  try {
    const m = await member();
    return m ? (await as(m, (c, o) => c.getFavorite({ productId }, o))).favorite : false;
  } catch (e) {
    console.error(e);
    return false;
  }
}

export async function setFavorite(productId: string, on: boolean) {
  const m = await mustMember();
  await (on ? as(m, (c, o) => c.addFavorite({ productId }, o)) : as(m, (c, o) => c.removeFavorite({ productId }, o)));
}

export async function setFavoriteNotice(notice: boolean) {
  await as(await mustMember(), (c, o) => c.setFavoriteNotice({ notice }, o));
}
