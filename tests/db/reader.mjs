import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const db = new PGlite();
await db.exec(
  "create schema auth;create role anon;create role authenticated;create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;",
);
await db.exec(
  readFileSync("supabase/migrations/20261230000100_reader.sql", "utf8"),
);
let id = crypto.randomUUID();
await db.exec(
  "insert into auth.users values('" +
    id +
    "');set role authenticated;set test.uid='" +
    id +
    "'",
);
const call = async (a, p = {}) =>
  (await db.query("select public.reader_space($1,$2) as data", [a, p])).rows[0]
    .data;
import assert from "node:assert/strict";
const other = crypto.randomUUID();
const login = async (key) =>
  db.exec(
    "reset role;insert into auth.users values('" +
      key +
      "') on conflict do nothing;set role authenticated;set test.uid='" +
      key +
      "'",
  );
const book = async () =>
  (
    await call("book", {
      title: "Confidencial",
      author: "Autor",
      kind: "manga",
      unit: "chapter",
      state: "Lendo",
    })
  ).books[0].id;
const wid = await book();
const club = (
  await call("create", {
    title: "Noite",
    capacity: 2,
    mode: "Híbrido",
    goal: 10,
  })
).clubs[0].id;
const code = (await call("invite", { club })).token;
await login(other);
assert.equal((await call("load")).books.length, 0);
await assert.rejects(db.query("select * from midnight.works"));
await assert.rejects(call("message", { club, body: "oi" }));
await assert.rejects(call("favorite", { id: wid }));
await call("join", { code });
await assert.rejects(call("join", { code }));
const title2 = await book();
const share = (key) => call("share", { club, aim: "Conversar", works: [key] });
await assert.rejects(share(wid));
assert.equal((await share(title2)).clubs[0].matches.length, 0);
await login(id);
assert.equal((await share(wid)).clubs[0].matches.length, 1);
await call("unshare", { club });
await login(other);
assert.equal((await call("load")).clubs[0].matches.length, 0);
const msg = await call("message", { club, body: "Teste", spoiler: "on" });
assert.equal(msg.clubs[0].messages[0].spoiler, true);

await login(id);
const choices = ["Filme", "Pizza"];
await call("propose", { club, choices });
const read = {
  id: wid,
  request: crypto.randomUUID(),
  pos: 1,
  from: 0,
  cycle: 1,
  minutes: 15,
};
let x = await call("read", read);
assert.equal(x.xp, 25);
assert.equal(x.clubs[0].members[0].score, 0);
assert.equal((await call("read", read)).xp, 25);
await assert.rejects(call("read", { ...read, request: crypto.randomUUID() }));
await login(other);
await assert.rejects(call("agree", { club, choices: ["X"] }));
x = await call("agree", { club, choices });
assert.equal(x.clubs[0].agreement.active, true);
assert.equal(x.clubs[0].agreement.prize, undefined);
assert.equal(x.history.length, 0);
await login(id);
x = await call("read", {
  ...read,
  request: crypto.randomUUID(),
  pos: 2,
  from: 1,
  minutes: 100,
});
assert.equal(x.xp, 105);
assert.equal(x.clubs[0].members[0].score, 80);
await db.exec(
  "reset role;update midnight.rounds set monday=monday-7,starts=starts-interval '7 days'; update midnight.members set joined=joined-interval '7 days';update midnight.entries set day=day-7,recorded=recorded-interval '7 days';set role authenticated",
);
x = await call("load");
assert(choices.includes(x.clubs[0].vault[0].prize));
assert.equal(x.clubs[0].members[0].score, 0);
await login(other);
await call("leave", { club });
assert.equal((await call("load")).clubs.length, 0);
await login(id);
assert.equal(
  (await call("load")).clubs[0].vault[0].prize,
  x.clubs[0].vault[0].prize,
);
await db.close();
console.log("reader: ok");
