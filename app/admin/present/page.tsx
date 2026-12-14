import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { slideIndexFromParam } from "../../present/_deck/timing";
import { AdminDeck } from "./admin-deck";

export async function generateMetadata({ searchParams }: PageProps<"/admin/present">): Promise<Metadata> {
  const { presenter } = await searchParams;
  return {
    title: `${presenter === "1" ? "Presenter view" : "Presentation"} | The Admin Area | Punchline Passport`,
    robots: { index: false, follow: false },
  };
}

// The admin area's in-page presentation. It sits outside the (console) route group, so it has no sidebar, but it
// runs the same superadmin check as every console page: anyone else is sent to /admin/login.
export default async function AdminPresentPage({ searchParams }: PageProps<"/admin/present">) {
  await requireAdmin();
  const { slide, presenter } = await searchParams;
  return <AdminDeck initialSlide={slideIndexFromParam(slide)} presenter={presenter === "1"} />;
}
