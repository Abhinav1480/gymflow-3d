import {writeFileSync} from 'node:fs';
import {exercises} from '../../mobile/src/exerciseCatalog.ts';
import {exerciseDetails} from '../../mobile/src/catalogDetails.ts';

const rows = exercises.map(e => ({...e, ...exerciseDetails(e)}));
const sql = `begin;
create temporary table expanded_catalog on commit drop as
select value as e from jsonb_array_elements($catalog$${JSON.stringify(rows)}$catalog$::jsonb);
insert into public.muscle_groups select e->>'muscle' from expanded_catalog union select jsonb_array_elements_text(e->'secondary') from expanded_catalog on conflict do nothing;
insert into public.gym_equipment select distinct jsonb_array_elements_text(e->'equipment') from expanded_catalog on conflict do nothing;
insert into public.exercises select e->>'id', e->>'name', e->>'muscle', e->>'difficulty', e->>'pattern', e-'secondary'-'equipment' from expanded_catalog
on conflict(id) do update set guidance=excluded.guidance;
insert into public.exercise_secondary_muscles select e->>'id', jsonb_array_elements_text(e->'secondary') from expanded_catalog on conflict do nothing;
insert into public.exercise_equipment select e->>'id', jsonb_array_elements_text(e->'equipment') from expanded_catalog on conflict do nothing;
insert into public.exercise_animations select e->>'id','offline-webgl',false from expanded_catalog where e->>'animationStatus'='implemented' on conflict do nothing;
commit;
`;
writeFileSync(new URL('../../backend/migrations/004_expanded_catalog.sql',import.meta.url), sql);
