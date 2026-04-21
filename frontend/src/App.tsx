import { BrowserRouter, Route, Routes } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div>TaskFlow</div>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
