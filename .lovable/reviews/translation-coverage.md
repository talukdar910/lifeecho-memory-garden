# Translation coverage

Rule: signed-in readers can translate written memories they are allowed to read into their chosen language, while originals and privacy stay unchanged.

| Place | Code checked | Result |
| --- | --- | --- |
| Community member posts | community.tsx PostCard | Restored TranslateButton, title/body translation, original toggle |
| My memories | dashboard.tsx, MemoryCard | Existing translation retained |
| Public member pages | echo.$memberId.tsx, MemoryCard | Existing signed-in translation retained; signed-out sign-in prompt retained |
| Archive original/Legacy memories | archive.$number.tsx, MemorialTimeline, MemoryCard | Existing translation retained and RLS enforced |
| Archive visitor contributions | MemorialTimeline, translateMemory | Added archive source; read through caller RLS before cache or AI |
| Fictional Community stories | FictionalLifeCard, fictional-lives.ts | Added translation; fictional disclosure and originals unchanged |
| Photos/videos/audio captions | PostCard, MemoryCard | Written titles/captions translate; media itself is unchanged |
| Reader language | profile.tsx, useReaderLanguage, memory-rules.ts | Profile preference then browser fallback; no settings changed |
| AI generation | translate.functions.ts, ai/translate.server.ts, ai/gateway.server.ts | Existing model and prompt preserved; only authorized source content used |
| Translation caches | memory_translations, content_translations | Existing cache unchanged; separate revision-aware cache for added sources, server-only |
| Background jobs / comments | Searched translation consumers across src | No translation background job or rendered comment conversation exists in current app |

Verification: real Bengali Community post translated to English and original restored; French fictional story freshly translated; private Bengali Archive contribution freshly translated and replayed, then test contribution deleted. Unit tests cover source validation, language selection, original toggle, and unchanged Community isolation.