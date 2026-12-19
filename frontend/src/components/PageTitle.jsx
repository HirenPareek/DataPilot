import { useEffect } from 'react';

export default function PageTitle({ title, description }) {
  useEffect(() => {
    document.title = title ? `${title} — DataPilot` : 'DataPilot';

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', description);
    }
  }, [title, description]);

  return null;
}
