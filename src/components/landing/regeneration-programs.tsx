import { DiscoveryPhoto } from "@/components/shared/discovery-ui";

type Program = Readonly<{
  title: string;
  discipline: string;
  region: string;
  duration: string;
  text: string;
  photo: string;
  alt: string;
}>;

export function RegenerationPrograms({
  programs,
}: Readonly<{ programs: readonly Program[] }>) {
  return (
    <div id="pilihan-regenerasi" className="stitch-regeneration-programs">
      <div className="stitch-regeneration-cards">
        {programs.map((program) => (
          <article key={program.title}>
            <div className="stitch-card-photo">
              <DiscoveryPhoto
                src={program.photo}
                alt={program.alt}
                sizes="(min-width: 1024px) 370px, (min-width: 768px) 92vw, 46vw"
              />
              <p className="stitch-program-photo-meta">
                <span>{program.region}</span>
                <span className="stitch-mono hidden md:inline">
                  {program.duration}
                </span>
              </p>
            </div>
            <div className="stitch-regeneration-card-copy">
              <p className="stitch-program-discipline">
                {program.discipline}
                <span className="stitch-mono md:hidden">
                  {program.duration}
                </span>
              </p>
              <h3>{program.title}</h3>
              <p className="stitch-intro">{program.text}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
