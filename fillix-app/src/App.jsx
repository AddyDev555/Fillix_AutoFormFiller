import React, { useEffect } from 'react'
import PopupPage from './popup/popup-page';

export default function App() {
  useEffect(() => {
    document.title = "Welcome to Fillix | Fill any form effortlessly!";
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', 'Fillix Application Main Page');
  }, []);
  return (
    <div>
      <PopupPage />
    </div>
  )
}
