import LabelLink from "../components/LabelLink";
import MusicPage from "../components/MusicPage";

export default function Home() {
  return (
    <>
      <MusicPage />
      <footer className="wrap">
        <img src="/images/footer-ram.webp" alt="" />
        <div className="credits">
          <span>© 2026 Dead Herd</span>
          <LabelLink />
        </div>
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
