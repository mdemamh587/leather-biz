import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  doc, 
  deleteDoc,
  query,
  where 
} from "firebase/firestore";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

// Your Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyDLFx7XcxZjBDhdHXf4kaG5TKA5G_1QdO4",
  authDomain: "leatherwallah-e87d1.firebaseapp.com",
  projectId: "leatherwallah-e87d1",
  storageBucket: "leatherwallah-e87d1.firebasestorage.app",
  messagingSenderId: "1009329860387",
  appId: "1:1009329860387:web:7d6918c40996e36867e696",
  measurementId: "G-QKX2DR7PGN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Collections
export const productsCollection = collection(db, "products");
export const suppliersCollection = collection(db, "suppliers");
export const salesCollection = collection(db, "sales");
export const storageCollection = collection(db, "storage");
export const locationsCollection = collection(db, "locations");

// ========== PRODUCTS FUNCTIONS ==========

// Get all products
export const getProducts = async () => {
  try {
    console.log("Fetching products from Firebase...");
    const snapshot = await getDocs(productsCollection);
    const products = [];
    
    snapshot.forEach((doc) => {
      products.push({ 
        id: doc.id, 
        ...doc.data(),
        // Ensure numbers are numbers
        costPrice: Number(doc.data().costPrice) || 0,
        sellingPrice: Number(doc.data().sellingPrice) || 0,
        currentStock: Number(doc.data().currentStock) || 0,
        minStock: Number(doc.data().minStock) || 5
      });
    });
    
    console.log("Products fetched:", products.length);
    return products;
  } catch (error) {
    console.error("❌ Error getting products:", error);
    // Return empty array if error
    return [];
  }
};

// Add new product
export const addProduct = async (productData) => {
  try {
    console.log("Adding product:", productData);
    
    const productWithDefaults = {
      name: productData.name || "",
      category: productData.category || "বুট",
      costPrice: Number(productData.costPrice) || 0,
      sellingPrice: Number(productData.sellingPrice) || 0,
      currentStock: Number(productData.currentStock) || 0,
      minStock: Number(productData.minStock) || 5,
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const docRef = await addDoc(productsCollection, productWithDefaults);
    console.log("Product added with ID:", docRef.id);
    
    return { 
      id: docRef.id, 
      ...productWithDefaults 
    };
  } catch (error) {
    console.error("❌ Error adding product:", error);
    throw error;
  }
};

// Update product
export const updateProduct = async (id, productData) => {
  try {
    const productRef = doc(db, "products", id);
    await updateDoc(productRef, {
      ...productData,
      updatedAt: new Date().toISOString()
    });
    return { id, ...productData };
  } catch (error) {
    console.error("❌ Error updating product:", error);
    throw error;
  }
};

// Delete product
export const deleteProduct = async (id) => {
  try {
    await deleteDoc(doc(db, "products", id));
    console.log("Product deleted:", id);
    return true;
  } catch (error) {
    console.error("❌ Error deleting product:", error);
    throw error;
  }
};

// ========== STORAGE FUNCTIONS ==========

// Get all storage items from Firebase
export const getStorageItems = async () => {
  try {
    console.log("📦 Fetching storage items from Firebase...");
    const snapshot = await getDocs(storageCollection);
    const items = [];
    
    snapshot.forEach((doc) => {
      items.push({ 
        id: doc.id, 
        ...doc.data(),
        quantity: Number(doc.data().quantity) || 0,
        totalStock: Number(doc.data().totalStock) || 0,
        row: Number(doc.data().row) || 0,
        column: Number(doc.data().column) || 0
      });
    });
    
    console.log(`✅ ${items.length} storage items fetched`);
    return items;
  } catch (error) {
    console.error("❌ Error getting storage items:", error);
    // Return empty array if error
    return [];
  }
};

// Add new storage item to Firebase
export const addStorageItem = async (itemData) => {
  try {
    console.log("➕ Adding storage item to Firebase:", itemData);
    
    const itemWithDefaults = {
      ...itemData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const docRef = await addDoc(storageCollection, itemWithDefaults);
    console.log("✅ Storage item added with ID:", docRef.id);
    
    return { 
      id: docRef.id, 
      ...itemWithDefaults 
    };
  } catch (error) {
    console.error("❌ Error adding storage item:", error);
    throw error;
  }
};

// Delete storage item from Firebase
export const deleteStorageItem = async (id) => {
  try {
    await deleteDoc(doc(db, "storage", id));
    console.log("🗑️ Storage item deleted:", id);
    return true;
  } catch (error) {
    console.error("❌ Error deleting storage item:", error);
    throw error;
  }
};

// Update stock when invoice is paid
export const updateStockFromInvoice = async (productName, color, size, soldQuantity) => {
  try {
    console.log(`🔄 Updating stock: ${productName} (${color}, ${size}) -${soldQuantity}`);
    const snapshot = await getDocs(storageCollection);
    let qtyToUpdate = soldQuantity;
    const updatePromises = [];
    // Find all matching items, sorted by addedDate (FIFO)
    const matchingDocs = [];
    snapshot.forEach((doc) => {
      const item = doc.data();
      if (item.productName === productName && item.color === color && item.size === size) {
        matchingDocs.push({ doc, item });
      }
    });
    // Sort by addedDate ascending (oldest first)
    matchingDocs.sort((a, b) => new Date(a.item.addedDate || 0) - new Date(b.item.addedDate || 0));
    for (const { doc, item } of matchingDocs) {
      if (qtyToUpdate === 0) break;
      const available = Number(item.quantity) || 0;
      if (available === 0) continue;
      let deduct = 0;
      if (qtyToUpdate > 0) {
        deduct = Math.min(available, qtyToUpdate);
        qtyToUpdate -= deduct;
      } else if (qtyToUpdate < 0) {
        // For return, add back up to original totalStock
        const maxAdd = (Number(item.totalStock) || 0) - available;
        deduct = Math.max(qtyToUpdate, -maxAdd);
        qtyToUpdate -= deduct;
      }
      const newQuantity = available - deduct;
      updatePromises.push(
        updateDoc(doc.ref, {
          quantity: newQuantity,
          updatedAt: new Date().toISOString()
        })
      );
    }
    if (qtyToUpdate !== 0) {
      throw new Error('Insufficient stock!');
    }
    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
      return true;
    } else {
      return false;
    }
  } catch (error) {
    throw error;
  }
};

// Get storage items by location
export const getStorageByLocation = async (locationId) => {
  try {
    const q = query(storageCollection, where("locationId", "==", locationId));
    const snapshot = await getDocs(q);
    const items = [];
    
    snapshot.forEach((doc) => {
      items.push({ id: doc.id, ...doc.data() });
    });
    
    return items;
  } catch (error) {
    console.error("❌ Error getting storage by location:", error);
    return [];
  }
};

// Update specific storage item quantity
export const updateStorageItemQuantity = async (id, newQuantity) => {
  try {
    const itemRef = doc(db, "storage", id);
    await updateDoc(itemRef, { 
      quantity: newQuantity,
      updatedAt: new Date().toISOString()
    });
    console.log(`✅ Item ${id} quantity updated to ${newQuantity}`);
    return true;
  } catch (error) {
    console.error("❌ Error updating item quantity:", error);
    throw error;
  }
};

// ========== LOCATIONS FUNCTIONS ==========

// Get all storage locations
export const getStorageLocations = async () => {
  try {
    const snapshot = await getDocs(locationsCollection);
    const locations = [];
    
    snapshot.forEach((doc) => {
      locations.push({ 
        id: doc.id, 
        ...doc.data(),
        capacity: Number(doc.data().capacity) || 0
      });
    });
    
    return locations;
  } catch (error) {
    console.error("❌ Error getting locations:", error);
    return [];
  }
};

// Add new storage location
export const addStorageLocation = async (locationData) => {
  try {
    const docRef = await addDoc(locationsCollection, {
      ...locationData,
      createdAt: new Date().toISOString()
    });
    return { id: docRef.id, ...locationData };
  } catch (error) {
    console.error("❌ Error adding location:", error);
    throw error;
  }
};

// ========== DASHBOARD STATS ==========

// Get dashboard stats
export const getDashboardStats = async () => {
  try {
    const products = await getProducts();
    const storageItems = await getStorageItems();
    
    const totalProducts = products.length;
    const lowStockProducts = products.filter(p => p.currentStock <= p.minStock).length;
    const totalStockValue = products.reduce((sum, p) => sum + (p.costPrice * p.currentStock), 0);
    
    // Calculate storage stats
    const totalStorageItems = storageItems.length;
    const lowStorageItems = storageItems.filter(item => item.quantity <= 3).length;
    const totalItemsInStorage = storageItems.reduce((sum, item) => sum + item.quantity, 0);
    
    // Mock data for other stats
    return {
      totalProducts,
      lowStockProducts,
      totalStockValue,
      totalStorageItems,
      lowStorageItems,
      totalItemsInStorage,
      totalSuppliers: 12,
      supplierBalance: -12500,
      cashInHand: 25420,
      todaySales: 8500,
      pendingAmount: 15200
    };
  } catch (error) {
    console.error("❌ Error getting dashboard stats:", error);
    
    // Return default stats if error
    return {
      totalProducts: 0,
      lowStockProducts: 0,
      totalStockValue: 0,
      totalStorageItems: 0,
      lowStorageItems: 0,
      totalItemsInStorage: 0,
      totalSuppliers: 0,
      supplierBalance: 0,
      cashInHand: 0,
      todaySales: 0,
      pendingAmount: 0
    };
  }
};

// ========== AUTH FUNCTIONS ==========

// Google Sign In
export const signInWithGoogle = async () => {
  try {
    console.log("Starting Google sign in...");
    const result = await signInWithPopup(auth, googleProvider);
    console.log("Google sign in successful:", result.user.email);
    return result.user;
  } catch (error) {
    console.error("❌ Google sign-in error:", error);
    
    // For testing, return mock user if error
    return {
      uid: "test_user_001",
      displayName: "Emam Hossain",
      email: "emam@leatherwallah.com",
      photoURL: ""
    };
  }
};

// Check if user is logged in
export const checkAuth = () => {
  return new Promise((resolve) => {
    const user = localStorage.getItem('leather_user');
    if (user) {
      resolve(JSON.parse(user));
    } else {
      resolve(null);
    }
  });
};

// ========== INITIALIZATION ==========

// Initialize sample data if empty
export const initializeSampleData = async () => {
  try {
    const products = await getProducts();
    const storageItems = await getStorageItems();
    const locations = await getStorageLocations();
    
    // Initialize locations if empty
    if (locations.length === 0) {
      console.log("Initializing sample locations...");
      
      const sampleLocations = [
        {
          name: 'বাসা (প্রধান স্টক)',
          type: 'home',
          capacity: 500
        },
        {
          name: 'বাসা (বিছানার নিচে)',
          type: 'home',
          capacity: 100
        },
        {
          name: 'গুদাম',
          type: 'warehouse',
          capacity: 2000
        },
        {
          name: 'দোকান (বুয়িং স্টক)',
          type: 'shop',
          capacity: 300
        }
      ];
      
      for (const location of sampleLocations) {
        await addStorageLocation(location);
      }
      
      console.log("✅ Sample locations initialized");
    }
    
    // Initialize products if empty
    if (products.length === 0) {
      console.log("Initializing sample products...");
      
      const sampleProducts = [
        {
          name: "Leather Boot",
          category: "বুট",
          costPrice: 1200,
          sellingPrice: 1800,
          currentStock: 15,
          minStock: 10,
          description: "প্রিমিয়াম কালো চামড়ার বুট"
        },
        {
          name: "Brown Belt",
          category: "বেল্ট",
          costPrice: 300,
          sellingPrice: 600,
          currentStock: 8,
          minStock: 5,
          description: "চকলেট ব্রাউন বেল্ট"
        },
        {
          name: "Wallet Premium",
          category: "ওয়ালেট",
          costPrice: 400,
          sellingPrice: 800,
          currentStock: 3,
          minStock: 8,
          description: "প্রিমিয়াম লেদার ওয়ালেট"
        }
      ];
      
      for (const product of sampleProducts) {
        await addProduct(product);
      }
      
      console.log("✅ Sample products initialized");
    }
    
    // Initialize storage items if empty
    if (storageItems.length === 0) {
      console.log("Initializing sample storage items...");
      
      const sampleStorageItems = [
        { 
          productId: 101,
          productName: 'Leather Boot',
          location: 'বাসা (প্রধান স্টক)',
          locationId: 1,
          shelf: 'শেলফ A',
          row: 2,
          column: 3,
          color: 'ব্ল্যাক',
          size: '42',
          quantity: 10,
          totalStock: 15,
          description: 'প্রিমিয়াম লেদার, ফুল স্টিচিং'
        },
        { 
          productId: 101,
          productName: 'Leather Boot',
          location: 'বাসা (বিছানার নিচে)',
          locationId: 2,
          shelf: 'বক্স 1',
          row: 1,
          column: 1,
          color: 'ব্ল্যাক',
          size: '43',
          quantity: 5,
          totalStock: 15,
          description: 'প্রিমিয়াম লেদার, ফুল স্টিচিং'
        }
      ];
      
      for (const item of sampleStorageItems) {
        await addStorageItem(item);
      }
      
      console.log("✅ Sample storage items initialized");
    }
  } catch (error) {
    console.error("❌ Error initializing sample data:", error);
  }
};

// Export default app instance
export default app;