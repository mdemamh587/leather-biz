import { doc, updateDoc } from "../services/firebase";
import { db } from "../services/firebase";

export const updateStorageItem = async (id, data) => {
  try {
    const itemRef = doc(db, "storage", id);
    await updateDoc(itemRef, {
      ...data,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("❌ Error updating storage item:", error);
    throw error;
  }
};
