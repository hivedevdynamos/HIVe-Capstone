import { useEffect } from "react";

function Home() {
  useEffect(() => {
    document.title = "Home | HIVe";
  }, []);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#cfe9ff_0%,#f9fbff_46%,#fff5f2_100%)]">
      <div className="flex min-h-[calc(100vh-88px)] items-center justify-center px-4 py-12">
        <div className="max-w-md rounded-3xl border border-white/60 bg-white/70 p-10 text-center shadow-[0_20px_60px_rgba(0,0,0,0.10)] backdrop-blur-md">
          <h1 className="mb-4 text-4xl font-extrabold text-[#8A1B1B]">
            Hello 👋
          </h1>
          <p className="text-lg text-[#6a4a4e]">This is the Home Page</p>
        </div>
      </div>
    </div>
  );
}

export default Home;
