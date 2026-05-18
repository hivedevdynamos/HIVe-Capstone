import { useState, useEffect, useContext } from "react";

function PublicClinicDirectory() {
  useEffect(() => {
    document.title = "Clinic Directory | HIVe";
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200">
      <div className="bg-white shadow-xl rounded-2xl p-10 text-center max-w-md w-full">
        <h1 className="text-4xl font-extrabold text-blue-600 mb-4">Hello 👋</h1>

        <p className="text-gray-700 text-lg">This is the Clinic Directory Page</p>
      </div>
    </div>
  );
}

export default PublicClinicDirectory;
