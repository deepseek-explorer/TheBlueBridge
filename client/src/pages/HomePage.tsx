import { Hero } from '../components/sections/home/Hero';
import { HowToJoin } from '../components/sections/home/HowToJoin';
import { WhatHappensInside } from '../components/sections/home/WhatHappensInside';
import { WhatItIs } from '../components/sections/home/WhatItIs';
import { WhatWeStandFor } from '../components/sections/home/WhatWeStandFor';
import { WhoItIsFor } from '../components/sections/home/WhoItIsFor';
import { useIsVisitor } from '../features/auth/useIsVisitor';

/** Paper and white take turns, with or without the section on joining (visitors only). */
export function HomePage() {
  const visitor = useIsVisitor();
  return (
    <>
      <Hero visitor={visitor} />
      <WhatItIs />
      <WhoItIsFor />
      {visitor && <HowToJoin />}
      <WhatHappensInside tone={visitor ? 'surface' : 'default'} />
      <WhatWeStandFor tone={visitor ? 'default' : 'surface'} />
    </>
  );
}
