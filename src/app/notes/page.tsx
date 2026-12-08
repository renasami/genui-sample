import { Suspense } from "react";
import { NotesApp } from "@/components/notes/notes-app";

export default function NotesIndexPage() {
  return (
    <Suspense>
      <NotesApp />
    </Suspense>
  );
}
