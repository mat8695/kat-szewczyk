import { getAboutMe } from "@/lib/sanity";
import FooterClient from "./FooterClient";

// Server/client split, so the About me text comes with the page.
export default async function Footer() {
  return <FooterClient about={await getAboutMe()} />;
}
