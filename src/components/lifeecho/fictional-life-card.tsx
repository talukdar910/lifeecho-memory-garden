import { BookOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FICTIONAL_LANGUAGE_LABEL, type FictionalLife } from "@/lib/fictional-lives";
import { TranslateButton, type Translation } from "./memory-tools";

export function FictionalLifeCard({ life }: { life: FictionalLife }) {
  const [translation, setTranslation] = useState<Translation | null>(null);
  return (
    <article lang={translation?.language ?? life.language} className="glass-post">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary"><BookOpen className="size-4" /></span>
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
        <span className="post-metadata max-w-16 text-right text-post-category sm:max-w-none">Fictional story</span>
      </header>
      <p className="post-metadata mt-3 text-muted-foreground">{new Date(`${life.date}T12:00:00Z`).toLocaleDateString(life.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
      <h3 className="mt-1 break-words text-xl">{translation?.title ?? life.title}</h3>
      <p className="mt-2 whitespace-pre-line leading-relaxed text-foreground">{translation ? translation.body : life.body}</p>
      <div className="mt-4 text-xs"><TranslateButton memoryId={life.id} source="fictional" translation={translation} onChange={setTranslation} /></div>
    </article>
  );
}