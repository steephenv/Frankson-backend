import { Event } from '../src/models/Event.js';
import { Gallery } from '../src/models/Gallery.js';
import { Wedding } from '../src/models/Wedding.js';
import { Wish } from '../src/models/Wish.js';
import { sampleEvents, sampleGallery, sampleSite, sampleWishes } from './sampleData.js';

/** Fills empty collections only. Existing content is never changed. */
export async function seedDatabase({ demoLetters = false } = {}) {
  const added = [];
  const fill = async (Model, docs) => {
    if (await Model.estimatedDocumentCount() > 0) return;
    await Model.insertMany(docs);
    added.push(`${docs.length} ${Model.collection.name}`);
  };
  await fill(Wedding, [{ live: sampleSite }]);
  await fill(Event, sampleEvents);
  await fill(Gallery, sampleGallery);
  if (demoLetters) await fill(Wish, sampleWishes);
  return added;
}
