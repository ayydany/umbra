import { credits } from "@/data/credits";

export const meta = () => [{ title: "Credits · Umbra" }];

export default function Credits() {
  return (
    <article className="max-w-2xl">
      <h1 className="m-0 text-3xl font-bold tracking-[-0.03em]">Credits</h1>
      {credits.length === 0 ? (
        <p className="text-subtext mt-4 leading-7">
          Every sound in Umbra is currently synthesized in your browser as it
          plays. Recordings, and the people who made them, will be listed here
          as they are added.
        </p>
      ) : (
        <>
          <p className="text-subtext mt-4 leading-7">
            Umbra synthesizes much of what you hear as it plays. These
            recordings come from generous people who shared them freely.
          </p>
          <ul className="mt-6 grid list-none gap-3 p-0">
            {credits.map((credit) => (
              <li
                key={`${credit.file} ${credit.source}`}
                className="border-border bg-card rounded-xl border px-4 py-3"
              >
                <a
                  className="text-mauve font-semibold"
                  href={credit.source}
                  rel="noreferrer"
                >
                  {credit.title}
                </a>{" "}
                <span className="text-subtext">
                  by {credit.author} · {credit.license}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
