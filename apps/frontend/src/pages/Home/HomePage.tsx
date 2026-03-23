import React, { useContext } from 'react';
import Home from '../../components/Home/Home';
import Canonical from '../../utils/Canonical';
import { GlobalContext } from '../../Context';

declare global {
  interface Window {
    posthog: any;
  }
}
const HomePage = () => {
  const { userName }: any = useContext(GlobalContext);
  const userId = localStorage.getItem('userId');
  window.posthog.identify(userId, {
    name: userName
  });
  return (
    <>
      <Canonical path='/' title='Home' />
      <Home />
    </>
  );
};

export default HomePage;
