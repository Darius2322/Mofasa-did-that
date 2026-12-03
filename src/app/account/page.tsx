import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function Account({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const { data: profile } = await supabase.from("profiles").select("full_name,phone,email").eq("id", user.id).single();

  async function updateProfile(formData: FormData) {
    "use server";
    const full_name = String(formData.get("full_name") ?? "").trim().slice(0, 100);
    const phone = String(formData.get("phone") ?? "").trim().slice(0, 20);
    const sb = await createClient();
    const {
      data: { user: current },
    } = await sb.auth.getUser();
    if (!current || full_name.length < 2) redirect("/account?saved=0");
    await sb.from("profiles").update({ full_name, phone }).eq("id", current.id);
    revalidatePath("/account");
    redirect("/account?saved=1");
  }

  return (
    <div className="mx-auto max-w-md px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold">My account</h1>
      <p className="mt-1 text-sm text-muted">{profile?.email ?? user.email}</p>

      {saved === "1" && <p role="status" className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">Profile saved.</p>}
      {saved === "0" && <p role="alert" className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">Please enter your full name.</p>}

      <form action={updateProfile} className="mt-6 space-y-4">
        <div>
          <label htmlFor="full_name" className="mb-1.5 block text-sm font-medium">Full name</label>
          <input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} className="field" required />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone number</label>
          <input id="phone" name="phone" type="tel" defaultValue={profile?.phone ?? ""} placeholder="07XX XXX XXX" className="field" />
        </div>
        <button type="submit" className="btn-primary w-full">Save changes</button>
      </form>

      <form action="/auth/logout" method="post" className="mt-4">
        <button type="submit" className="btn-secondary w-full">Log out</button>
      </form>
    </div>
  );
}
