import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BackButton = ({ to = -1 }) => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(to)}
      className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-4 p-2 rounded-lg hover:bg-gray-200 transition"
      title="Go back"
    >
      <ArrowLeft size={24} />
    </button>
  );
};

export default BackButton;
