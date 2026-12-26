import type { Metadata } from "next";
import { NotFoundScreen } from "@/components/system-states";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "The page you are looking for could not be found. Head back to GreenBasket to keep shopping fresh picks.",
};

export default function NotFound() {
  return <NotFoundScreen />;
}
