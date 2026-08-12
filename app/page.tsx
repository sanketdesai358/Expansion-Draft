import type { Metadata } from "next";
import { ExpansionApp } from "@/components/ExpansionApp";
import { players, teams } from "@/data";

export const metadata: Metadata = {
  title: "Build the NBA's Next Team",
  description:
    "Create an expansion franchise and draft your roster from the NBA's available players.",
};

export default function Home() {
  return <ExpansionApp players={players} teams={teams} />;
}
