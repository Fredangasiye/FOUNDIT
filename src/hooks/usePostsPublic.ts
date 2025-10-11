import { useState, useEffect } from 'react';
import { createPost, getPosts, getPostsByCategory, deletePost as firestoreDeletePost, updatePost } from '../services/firestoreService';
// import { trackAdminAction, trackBulkOperation } from '../utils/analytics';
import { Post, CreatePostData } from '../types';
import { db } from '../config/firebase';
import { collection, getDocs, updateDoc, query, where, doc, addDoc, serverTimestamp } from 'firebase/firestore';

// Admin configuration - change this to your details
const ADMIN_EMAIL = 'fred@foundit.com'; // Change this to your email
const ADMIN_PHONE = '0795774877'; // Change this to your phone

// Generate a unique device fingerprint for admin persistence
const getDeviceFingerprint = () => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('Device fingerprint', 2, 2);
  }
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    canvas.toDataURL()
  ].join('|');
  
  // Create a simple hash of the fingerprint
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
};

// Migration function to update old category names and remove example tags
const migrateCategories = async () => {
  try {
    console.log('🔄 Starting category migration...');
    
    // Get all posts with the old category name
    const postsRef = collection(db, 'posts');
    const q = query(postsRef, where('category', '==', 'For Sale/Services'));
    const querySnapshot = await getDocs(q);
    
    console.log(`📊 Found ${querySnapshot.size} posts to migrate`);
    
    if (querySnapshot.size === 0) {
      console.log('✅ No posts need migration');
    } else {
      console.log('📝 Posts to migrate:');
      querySnapshot.docs.forEach((doc, index) => {
        const data = doc.data();
        console.log(`${index + 1}. ${data.title} (${data.category})`);
      });
      
      const updatePromises = querySnapshot.docs.map(async (docSnapshot) => {
        const postData = docSnapshot.data();
        console.log(`🔄 Migrating post: ${postData.title}`);
        
        // Update the category to the new name
        await updateDoc(doc(db, 'posts', docSnapshot.id), {
          category: 'For Sale/Give away'
        });
        
        console.log(`✅ Migrated: ${postData.title}`);
      });
      
      await Promise.all(updatePromises);
      console.log('🎉 Category migration completed successfully!');
    }
    
    // Also check for the specific "Professional Photography Services" post and remove its example tag
    // Removed the 'where('isAdminPost', '==', true)' condition to make it more robust
    const photographyPostQuery = query(postsRef, where('title', '==', 'Professional Photography Services'));
    const photographyPostSnapshot = await getDocs(photographyPostQuery);

    if (photographyPostSnapshot.size > 0) {
      console.log(`📝 Found ${photographyPostSnapshot.size} "Professional Photography Services" posts to ensure EXAMPLE tag is removed.`);
      photographyPostSnapshot.docs.forEach(async (docSnapshot) => {
        const postData = docSnapshot.data();
        if (postData.isAdminPost !== false) { // Only update if it's not already false
          console.log(`🔄 Setting isAdminPost to false for: ${postData.title}`);
          await updateDoc(doc(db, 'posts', docSnapshot.id), {
            isAdminPost: false,
          });
          console.log(`✅ Ensured EXAMPLE tag is removed from: ${postData.title}`);
        } else {
          console.log(`☑️ "Professional Photography Services" post already has isAdminPost: false.`);
        }
      });
    } else {
      console.log('✅ "Professional Photography Services" post not found or does not need example tag removal.');
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
};

// Ensure 'Huntingdon Terrace' estate exists and assign legacy posts without estate to it
const migrateHuntingdonEstate = async () => {
  try {
    console.log('🔄 Ensuring Huntingdon Terrace estate and assigning legacy posts...');
    const estatesRef = collection(db, 'estates');
    // Find estate by name
    const existing = await getDocs(query(estatesRef, where('name', '==', 'Huntingdon Terrace')));
    let estateId: string | null = null;
    if (existing.empty) {
      const created = await addDoc(estatesRef, {
        name: 'Huntingdon Terrace',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      estateId = created.id;
      console.log('🏡 Created estate Huntingdon Terrace with id:', estateId);
    } else {
      estateId = existing.docs[0].id;
      console.log('🏡 Estate Huntingdon Terrace exists with id:', estateId);
    }

    if (!estateId) return;

    // Assign estate to posts missing the estate field
    const postsRef = collection(db, 'posts');
    const legacyPosts = await getDocs(query(postsRef, where('estate', '==', null as any)));
    // Also cover documents with no 'estate' field via client-side filter
    const allPosts = await getDocs(postsRef);
    const postsNeedingEstate = allPosts.docs.filter(d => !(d.data() as any).estate);

    const updatePromises = postsNeedingEstate.map(d => updateDoc(doc(db, 'posts', d.id), { estate: 'Huntingdon Terrace' }));
    await Promise.all(updatePromises);
    console.log(`✅ Assigned estate to ${updatePromises.length} legacy posts`);
  } catch (err) {
    console.error('❌ Huntingdon migration failed:', err);
  }
};

export const usePosts = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [examplePostsAdded, setExamplePostsAdded] = useState(() => {
    return localStorage.getItem('foundit_example_posts_added') === 'true';
  });
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  
  // Initialize admin state with device-specific check
  const checkAdminStatus = () => {
    const adminEmail = localStorage.getItem('foundit_admin_email');
    const adminPhone = localStorage.getItem('foundit_admin_phone');
    const adminDevice = localStorage.getItem('foundit_admin_device');
    const currentDevice = getDeviceFingerprint();
    
    // Check if admin credentials match AND device matches
    const credentialsMatch = adminEmail === ADMIN_EMAIL && adminPhone === ADMIN_PHONE;
    const deviceMatches = adminDevice === currentDevice;
    
    return credentialsMatch && deviceMatches;
  };
  
  const [isAdmin, setIsAdmin] = useState(checkAdminStatus);

  // Check if current user is admin on component mount and when posts change
  useEffect(() => {
    const checkAdmin = () => {
      const adminEmail = localStorage.getItem('foundit_admin_email');
      const adminPhone = localStorage.getItem('foundit_admin_phone');
      const adminDevice = localStorage.getItem('foundit_admin_device');
      const currentDevice = getDeviceFingerprint();
      
      // Check if admin credentials match AND device matches
      const credentialsMatch = adminEmail === ADMIN_EMAIL && adminPhone === ADMIN_PHONE;
      const deviceMatches = adminDevice === currentDevice;
      
      return credentialsMatch && deviceMatches;
    };
    
    // Set admin state immediately
    const adminStatus = checkAdmin();
    setIsAdmin(adminStatus);
    
    // Also listen for storage changes (in case admin logs in/out in another tab)
    const handleStorageChange = () => {
      setIsAdmin(checkAdmin());
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Load posts from Firebase on component mount
  useEffect(() => {
    loadPosts();
  }, []);

  // Add example posts after posts are loaded - DISABLED TO PREVENT DUPLICATES
  // useEffect(() => {
  //   if (!loading && posts.length === 0) {
  //     addExamplePostsIfNeeded();
  //   }
  // }, [loading, posts.length]);

  const addExamplePostsIfNeeded = async () => {
    // Wait for posts to load first, then check if we need examples
    if (loading || examplePostsAdded) return;
    
    // Check if example posts already exist (we expect 6 example posts)
    const adminPosts = posts.filter(post => post.isAdminPost === true);
    if (adminPosts.length >= 6) {
      console.log('Example posts already exist, skipping...');
      setExamplePostsAdded(true);
      localStorage.setItem('foundit_example_posts_added', 'true');
      return;
    }
    
    // Only add examples if there are no posts at all
    if (posts.length === 0) {
      const examplePosts: CreatePostData[] = [
        {
          title: "Lost: Black iPhone 13 Pro",
          description: "I lost my black iPhone 13 Pro yesterday evening around 7 PM. It has a clear case with a photo of my family inside. The phone was last seen near the main entrance. It's very important to me as it contains precious family photos. Please contact me if found!",
          category: "Lost" as const,
          contactName: "Sarah Johnson",
          contactPhone: "0821234567",
          contactEmail: "sarah.johnson@email.com",
          contactWhatsApp: "0821234567",
          unitNumber: "Unit 15",
          image: "/example-images/lost-iphone.svg",
          isAdminPost: true
        },
        {
          title: "Found: Blue Backpack with Laptop",
          description: "Found a blue backpack containing a Dell laptop near the parking area this morning. The backpack also has some books and a water bottle. I've kept it safe and would like to return it to the rightful owner. Please describe the contents to claim it.",
          category: "Found" as const,
          contactName: "Mike Chen",
          contactPhone: "0834567890",
          contactEmail: "mike.chen@email.com",
          contactWhatsApp: "0834567890",
          unitNumber: "Unit 8",
          image: "/example-images/found-backpack.svg",
          isAdminPost: true
        },
        {
          title: "Professional Photography Services",
          description: "Offering professional photography services for events, portraits, and real estate. 10+ years experience with high-quality equipment. Specializing in family portraits, corporate events, and property photography. Competitive rates and flexible scheduling available.",
          category: "For Sale/Give away" as const,
          price: 500,
          contactName: "David Wilson",
          contactPhone: "0845678901",
          contactEmail: "david.wilson@photography.com",
          contactWhatsApp: "0845678901",
          unitNumber: "Unit 22",
          image: "/example-images/photography-service.svg",
          website: "https://davidwilsonphotography.com",
          socialMedia: "https://instagram.com/davidwilsonphoto",
          isAdminPost: false
        },
        {
          title: "Lost: Golden Retriever - Max",
          description: "Our beloved golden retriever Max went missing yesterday afternoon. He's 3 years old, very friendly, and wearing a blue collar with our contact info. Last seen near the playground area. He responds to his name and loves treats. Please help us find him!",
          category: "Lost" as const,
          contactName: "Emma Thompson",
          contactPhone: "0856789012",
          contactEmail: "emma.thompson@email.com",
          contactWhatsApp: "0856789012",
          unitNumber: "Unit 12",
          image: "/example-images/lost-dog.svg",
          isAdminPost: true
        },
        {
          title: "Found: Set of Car Keys",
          description: "Found a set of car keys with a small keychain near the mailboxes. The keys appear to be for a Toyota vehicle. I've left them with the building security. Please contact me to describe the keychain to claim them.",
          category: "Found" as const,
          contactName: "Lisa Park",
          contactPhone: "0867890123",
          contactEmail: "lisa.park@email.com",
          contactWhatsApp: "0867890123",
          unitNumber: "Unit 5",
          image: "/example-images/found-keys.svg",
          isAdminPost: true
        },
        {
          title: "Home Tutoring - Mathematics & Science",
          description: "Experienced tutor offering mathematics and science tutoring for high school students. Bachelor's degree in Engineering with 5+ years teaching experience. Available evenings and weekends. Can help with exam preparation and homework assistance.",
          category: "For Sale/Give away" as const,
          price: 200,
          contactName: "Dr. James Miller",
          contactPhone: "0878901234",
          contactEmail: "james.miller@tutoring.com",
          contactWhatsApp: "0878901234",
          unitNumber: "Unit 18",
          image: "/example-images/tutoring-service.svg",
          website: "https://jamesmiller-tutoring.com",
          socialMedia: "https://facebook.com/jamesmiller-tutoring",
          isAdminPost: true
        }
      ];

      // Add each example post to Firebase
      for (const postData of examplePosts) {
        try {
          const postId = await createPost({
            ...postData,
            datePosted: new Date()
          });
          console.log(`Created example post with ID: ${postId}`);
        } catch (error) {
          console.error('Error adding example post:', error);
        }
      }
      
      // Reload posts to show the examples
      await loadPosts();
      setExamplePostsAdded(true);
      localStorage.setItem('foundit_example_posts_added', 'true');
    }
  };

  const loadPosts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Run category migration only; skip estate writes to avoid permission issues in production
      await migrateCategories();
      // await migrateHuntingdonEstate();
      
      const fetchedPosts = await getPosts();
      console.log('📋 Loaded posts:', fetchedPosts.length);
      console.log('📋 Post categories:', fetchedPosts.map(p => `${p.title}: ${p.category}`));
      setPosts(fetchedPosts);
    } catch (error: any) {
      console.error('Error loading posts:', error);
      setError(error.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const loadPostsByCategory = async (category: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const fetchedPosts = await getPostsByCategory(category);
      setPosts(fetchedPosts);
    } catch (error: any) {
      console.error('Error loading posts by category:', error);
      setError(error.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const addPost = async (postData: Omit<CreatePostData, 'datePosted' | 'isAdminPost'>): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const newPost: Post = {
        ...postData,
        id: Date.now().toString(),
        datePosted: new Date(),
        isAdminPost: false
      };

      await createPost(newPost);
      await loadPosts(); // Reload posts to get the latest data
      return true;
    } catch (error: any) {
      console.error('Error creating post:', error);
      setError(error.message || 'Failed to create post');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deletePost = async (postId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      await firestoreDeletePost(postId);
      await loadPosts(); // Reload posts after deletion
      
      // Track admin delete action
      // if (isAdmin) {
      //   trackAdminAction('delete_post', postId);
      // }
      
      return true;
    } catch (error: any) {
      console.error('Error deleting post:', error);
      setError(error.message || 'Failed to delete post');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const editPost = async (postId: string, updatedData: Partial<Post>): Promise<boolean> => {
    setLoading(true);
    setError(null);
    
    try {
      // Update post in Firebase
      await updatePost(postId, updatedData);
      
      // Update local state
      const updatedPosts = posts.map(post => 
        post.id === postId ? { ...post, ...updatedData } : post
      );
      setPosts(updatedPosts);
      
      // Track admin edit action
      // if (isAdmin) {
      //   trackAdminAction('edit_post', postId);
      // }
      
      return true;
    } catch (error: any) {
      console.error('Error editing post:', error);
      setError(error.message || 'Failed to edit post');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Bulk delete functions
  const togglePostSelection = (postId: string) => {
    setSelectedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const selectAllPosts = () => {
    setSelectedPosts(new Set(posts.map(post => post.id)));
    
    // Track bulk operation
    // if (isAdmin) {
    //   trackBulkOperation('select_all', posts.length);
    // }
  };

  const clearSelection = () => {
    setSelectedPosts(new Set());
    
    // Track bulk operation
    // if (isAdmin) {
    //   trackBulkOperation('clear_selection', 0);
    // }
  };

  const bulkDeletePosts = async (): Promise<boolean> => {
    if (selectedPosts.size === 0) return false;
    
    setLoading(true);
    setError(null);
    
    try {
      // Delete all selected posts
      const deletePromises = Array.from(selectedPosts).map(postId => 
        firestoreDeletePost(postId)
      );
      
      await Promise.all(deletePromises);
      
      // Track bulk delete action
      // if (isAdmin) {
      //   trackAdminAction('bulk_delete', undefined, selectedPosts.size);
      //   trackBulkOperation('bulk_delete', selectedPosts.size);
      // }
      
      // Clear selection and reload posts
      setSelectedPosts(new Set());
      await loadPosts();
      return true;
    } catch (error: any) {
      console.error('Error bulk deleting posts:', error);
      setError(error.message || 'Failed to delete posts');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getFilteredPosts = (category: string) => {
    return posts.filter(post => post.category === category);
  };

  const handleAdminLogin = (email: string, phone: string) => {
    if (email === ADMIN_EMAIL && phone === ADMIN_PHONE) {
      const deviceFingerprint = getDeviceFingerprint();
      
      localStorage.setItem('foundit_admin_email', email);
      localStorage.setItem('foundit_admin_phone', phone);
      localStorage.setItem('foundit_admin_device', deviceFingerprint);
      setIsAdmin(true);
      
      // Trigger storage event for other tabs
      window.dispatchEvent(new Event('storage'));
      
      // Track admin login
      // trackAdminAction('login');
      
      console.log('Admin login successful on device:', deviceFingerprint);
      return true;
    }
    return false;
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('foundit_admin_email');
    localStorage.removeItem('foundit_admin_phone');
    localStorage.removeItem('foundit_admin_device');
    setIsAdmin(false);
    
    // Trigger storage event for other tabs
    window.dispatchEvent(new Event('storage'));
    
    // Track admin logout
    // trackAdminAction('logout');
    
    console.log('Admin logout - device access revoked');
  };

  return {
    posts,
    loading,
    error,
    isAdmin,
    selectedPosts,
    addPost,
    deletePost,
    editPost,
    loadPosts,
    loadPostsByCategory,
    getFilteredPosts,
    handleAdminLogin,
    handleAdminLogout,
    togglePostSelection,
    selectAllPosts,
    clearSelection,
    bulkDeletePosts
  };
};