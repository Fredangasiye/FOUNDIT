import React from 'react';
import { ESTATES } from '../config/estates';

interface EstatesPageProps {
  onSelectEstate: (estateId: string) => void;
}

export const EstatesPage: React.FC<EstatesPageProps> = ({ onSelectEstate }) => {
  return (
    <div className="min-h-screen bg-gray-900">
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-4xl mx-auto px-4 py-5">
          <h1 className="text-2xl font-bold text-gray-100">Select Your Estate</h1>
          <p className="text-gray-400 mt-1">Choose your living estate to view relevant posts</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ESTATES.map((estate) => (
          <button
            key={estate.id}
            onClick={() => onSelectEstate(estate.name)}
            className="group bg-white rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-all border border-gray-200"
          >
            <div className="h-40 bg-gray-100 overflow-hidden">
              {estate.image ? (
                <img src={estate.image} alt={estate.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">No image</div>
              )}
            </div>
            <div className="p-4 text-left">
              <div className="text-lg font-semibold text-gray-900">{estate.name}</div>
              {estate.description && (
                <div className="text-sm text-gray-500 mt-1">{estate.description}</div>
              )}
              <div className="mt-3 inline-block text-sm text-white bg-blue-600 px-3 py-1 rounded-lg">Select</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default EstatesPage;

