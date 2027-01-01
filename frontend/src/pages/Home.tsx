import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WIDGETS } from '@busybuddy/shared';
import { Nav } from '../components/Nav';
import { DevicePreview } from '../components/DevicePreview';
import { WidgetCard } from '../components/WidgetCard';
import { Honeycomb } from '../components/Honeycomb';
import { Footer } from '../components/Footer';

export default function Home() {
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const widget = WIDGETS[active];

  const openWidget = (i: number) => navigate(`/widgets#${WIDGETS[i].id}`);

  return (
    <div className="min-h-screen">
      <div className="bg-honey">
        <Nav />
        <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 pb-20 pt-10 md:grid-cols-2 md:pb-28">
          <div>
            <h1 className="title">Six promotion tools for Shopify stores, in one app</h1>
            <p className="mb-8 mt-6 text-xl">
              Build the offer, announce it, and bring shoppers back.
            </p>
            <Link to="/widgets" className="button">
              Explore Widgets
            </Link>
          </div>
          <Honeycomb className="mx-auto w-full max-w-lg" />
        </section>
      </div>

      <section className="bg-sand px-6 py-20 md:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="heading">Six tools, one app</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WIDGETS.map((w, i) => (
              <WidgetCard
                key={w.id}
                widget={w}
                active={i === active}
                onActivate={() => setActive(i)}
                onOpen={() => openWidget(i)}
              />
            ))}
          </div>

          <div className="mt-16 grid items-center gap-10 lg:grid-cols-[3fr_2fr]">
            <DevicePreview widget={widget} />
            <div>
              <h3 className="text-3xl">{widget.name}</h3>
              <dl className="mt-6 flex flex-col gap-5">
                {widget.blurbs.map((b) => (
                  <div key={b.t}>
                    <dt className="font-semibold">{b.t}</dt>
                    <dd className="mt-1 text-muted">{b.d}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
