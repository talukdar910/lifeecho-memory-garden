import { BookOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FICTIONAL_LANGUAGE_LABEL, type FictionalLife } from "@/lib/fictional-lives";
import { TranslateButton, type Translation } from "./memory-tools";

export function FictionalLifeCard({ life }: { life: FictionalLife }) {
  const [translation, setTranslation] = useState<Translation | null>(null);
  return (
    <article lang={translation?.language ?? life.language} className="glass-panel overflow-hidden rounded-lg p-5">
      <header className="flex items-start gap-3">
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-primary"><BookOpen className="size-5" /></span>
        <div className="min-w-0">
          <Dialog>
            <DialogTrigger asChild><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left font-semibold text-foreground">{life.name}</Button></DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
              <DialogTitle>{life.name}</DialogTitle>
              <DialogDescription>Fictional profile · {life.country} · {FICTIONAL_LANGUAGE_LABEL[life.language]}</DialogDescription>
              <p lang={life.language} className="leading-relaxed">{life.bio}</p>
            </DialogContent>
          </Dialog>
          <p className="post-metadata mt-1 text-muted-foreground">{life.country} · {FICTIONAL_LANGUAGE_LABEL[life.language]}</p>
        </div>
        <span className="post-metadata ml-auto shrink-0 text-post-category">Fictional story</span>
      </header>
      <p className="post-metadata mt-4 text-muted-foreground">{new Date(`${life.date}T12:00:00Z`).toLocaleDateString(life.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
      <h3 className="mt-2 break-words text-2xl">{translation?.title ?? life.title}</h3>
      <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground">{translation ? translation.body : life.body}</p>
      <div className="mt-4 text-xs"><TranslateButton memoryId={life.id} source="fictional" translation={translation} onChange={setTranslation} /></div>
    </article>
  );
}