/* Individual case files are the source of truth.
   No combined JSON is needed. */

window.CaseData = (() => {
  const categories = ['location', 'industry', 'discipline'];
  const sections = ['situation', 'task', 'action', 'result', 'reflection', 'yield'];
  const labels = ['Situation', 'Tasks', 'Actions', 'Results', 'Reflection', 'Yield'];

  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));

  function validateCase(value, id) {
    if (!value || value.id !== id) {
      throw new Error(`${id}: file ID does not match filename`);
    }

    for (const key of ['name', 'tagline']) {
      if (typeof value[key] !== 'string' || !value[key].trim()) {
        throw new Error(`${id}: missing ${key}`);
      }
    }

    for (const key of categories) {
      if (!Array.isArray(value[key]) || !value[key].every(tag => typeof tag === 'string' && tag.trim())) {
        throw new Error(`${id}: invalid ${key} tags`);
      }
    }

    for (const key of sections) {
      if (typeof value.starry?.[key] !== 'string' || !value.starry[key].trim()) {
        throw new Error(`${id}: missing ${key}`);
      }
    }

    return value;
  }

  async function loadAll() {
    const ids = Array.from(
      {length: 99},
      (_, i) => `CS${String(i + 1).padStart(2, '0')}`
    );

    const results = await Promise.all(ids.map(async id => {
      const path = `./casestudies/${id}.json`;

      try {
        const response = await fetch(path, {cache: 'no-cache'});

        if (response.status === 404) return null;

        if (!response.ok) {
          throw new Error(`${path}: HTTP ${response.status}`);
        }

        return {
          ...validateCase(await response.json(), id),
          path
        };

      } catch (error) {
        console.error(`Could not load ${id}`, error);
        return {id, path, unavailable: true};
      }
    }));

    return results.filter(Boolean);
  }

  function matches(study, params) {
    if (study.unavailable) {
      return !categories.some(key => params.getAll(key).length);
    }

    return categories.every(key => {
      const selected = params.getAll(key);

      return selected.length === 0 ||
        selected.some(tag => study[key].includes(tag));
    });
  }

  function link(id, params) {
    const query = new URLSearchParams(params);
    query.set('id', id);
    return `./CStemplate.html?${query}`;
  }

  return {
    categories,
    sections,
    labels,
    escape,
    loadAll,
    matches,
    link
  };
})();
