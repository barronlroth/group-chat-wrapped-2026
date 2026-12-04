import { Routes, Route, Navigate } from 'react-router-dom';
import PickerPage from './picker/PickerPage';
import EditorialWrapped from './prototypes/editorial/EditorialWrapped';
import IMessageWrapped from './prototypes/imessage/IMessageWrapped';
import ZineWrapped from './prototypes/zine/ZineWrapped';
import { getPreloadedWrapped } from './shared/useWrappedData';

export default function App() {
  const isStaticExport = Boolean(getPreloadedWrapped());
  return (
    <Routes>
      <Route path="/" element={isStaticExport ? <IMessageWrapped /> : <PickerPage />} />
      <Route path="/editorial" element={<EditorialWrapped />} />
      <Route path="/imessage" element={<IMessageWrapped />} />
      <Route path="/zine" element={<ZineWrapped />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
