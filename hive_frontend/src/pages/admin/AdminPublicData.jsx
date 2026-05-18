import { useEffect } from "react";

function AdminPublicData() {
  useEffect(() => {
    document.title = "Public Data | HIVe";
  }, []);

  return (
    <div className="h-full bg-[#FFF9F9] flex items-center justify-center">
      <div className="bg-white shadow-xl rounded-2xl p-10 text-center max-w-md w-full border border-[#ead8d8] mx-auto">
        <h1 className="text-4xl font-extrabold text-[#8A1B1B] mb-4">
          Public Data
        </h1>

        <p className="text-[#6a4a4e] text-lg">Welcome to the Public Data</p>
      </div>
    </div>
  );
}

export default AdminPublicData;
