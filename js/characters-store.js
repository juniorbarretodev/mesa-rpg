// Personagens salvos na conta do jogador: users/{uid}/characters/{id}.
// Cada personagem é só texto (alguns KB); a foto fica no ImgBB e aqui só o endereço.
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { AuthSystem } from './auth.js';
import { normalizeCharacter } from './character.js';

const col = () => collection(db, 'users', AuthSystem.currentUser.uid, 'characters');
const ref = (id) => doc(db, 'users', AuthSystem.currentUser.uid, 'characters', id);

export const CharacterStore = {
  async list() {
    const snap = await getDocs(col());
    return snap.docs
      .map(d => ({ ...normalizeCharacter({ ...d.data(), id: d.id }), updatedAt: d.data().updatedAt }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  },

  async get(id) {
    const snap = await getDoc(ref(id));
    return snap.exists() ? normalizeCharacter({ ...snap.data(), id: snap.id }) : null;
  },

  async save(character) {
    const c = normalizeCharacter(character);
    const { id, ...data } = c;
    await setDoc(ref(id), { ...data, updatedAt: serverTimestamp() });
    return c;
  },

  async remove(id) {
    await deleteDoc(ref(id));
  }
};
