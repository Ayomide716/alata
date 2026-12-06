import Link from "next/link";
import { PageBar } from "@/components/PageBar";

export default function NotFound() {
  return (
    <>
      <PageBar />
      <main className="mx-auto grid max-w-xl place-items-center px-5 py-24 text-center">
        <p className="font-display text-[7rem] leading-none font-extrabold tracking-tight text-honey-500">404</p>
        <h1 className="font-display mt-4 text-3xl font-bold text-palm-800">This plate is empty</h1>
        <p className="mt-2 text-ink-soft">The page you followed doesn&apos;t exist, or it has moved. The menu is still right here.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/#menu" className="btn bg-palm-800 text-milk hover:bg-palm-700">
            See the menu
          </Link>
          <Link href="/orders" className="btn text-palm-800 ring-1 ring-milk-300 hover:bg-milk-200">
            My orders
          </Link>
        </div>
      </main>
    </>
  );
}
