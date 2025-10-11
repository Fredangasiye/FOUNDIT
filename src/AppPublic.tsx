import React, { useState } from 'react';
// Temporarily disable analytics in case of render issues; re-enable after fix
// import { Analytics } from '@vercel/analytics/react';
// import { SpeedInsights } from '@vercel/speed-insights/react';
import { HomePage } from './components/HomePage';
import { NewPostPage } from './components/NewPostPage';
import { LostPage } from './components/LostPage';
import { FoundPage } from './components/FoundPage';
import { ForSalePage } from './components/ForSalePage';
import { EventsPage } from './components/EventsPage';
import { EstatesPage } from './components/EstatesPage';
import { usePosts } from './hooks/usePostsPublic';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message?: string }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, message: error?.message || 'Unknown error' };
  }
  componentDidCatch(error: any, info: any) {
    console.error('Render error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 p-6">
          <div className="max-w-md w-full bg-white rounded-lg p-6 text-center">
            <h2 className="text-lg font-semibold mb-2">Something went wrong</h2>
            <p className="text-sm text-gray-600 mb-4">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children as any;
  }
}

function App() {
  console.log('App component initializing...');
  const [currentPage, setCurrentPage] = useState<'Home' | 'NewPost' | 'Lost' | 'Found' | 'ForSale' | 'Events'>('Home');
  const [activeCategory, setActiveCategory] = useState<'Lost' | 'Found' | 'For Sale/Give away' | 'EVENTS'>('For Sale/Give away');
  const [selectedEstate, setSelectedEstate] = useState<string | null>(() => {
    try {
      return localStorage.getItem('foundit_selected_estate');
    } catch {
      return null;
    }
  });
  
  // Test analytics on app load
  // Analytics disabled temporarily
  React.useEffect(() => {}, []);
  
  console.log('About to call usePosts hook...');
  const {
    posts,
    loading: postsLoading,
    error: postsError,
    isAdmin,
    selectedPosts,
    addPost,
    deletePost,
    editPost,
    loadPostsByCategory,
    getFilteredPosts,
    handleAdminLogin,
    handleAdminLogout,
    togglePostSelection,
    selectAllPosts,
    clearSelection,
    bulkDeletePosts
  } = usePosts();
  console.log('usePosts hook completed', { posts: posts.length, loading: postsLoading, error: postsError });

  const handleCreatePost = async (postData: any): Promise<boolean> => {
    const payload = selectedEstate ? { ...postData, estate: selectedEstate } : postData;
    const success = await addPost(payload);
    if (success) {
      setCurrentPage('Home');
    }
    return success;
  };

  const navigate = (page: 'Home' | 'NewPost' | 'Lost' | 'Found' | 'ForSale' | 'Events') => {
    setCurrentPage(page);
  };

  const onAdminLogin = (email: string, phone: string): boolean => {
    const ok = handleAdminLogin(email, phone);
    // Force a render cycle without state loops
    if (ok) setCurrentPage(p => p);
    return ok;
  };

  const onAdminLogout = (): void => {
    handleAdminLogout();
  };

  // Show loading state while posts are being loaded
  if (postsLoading && posts.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading posts...</p>
        </div>
      </div>
    );
  }

  // Show error state if there's an error
  if (postsError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 text-lg font-semibold mb-4">Error Loading Posts</div>
          <p className="text-gray-600 mb-4">{postsError}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Main app pages
  // Accept either estate name or id saved in localStorage
  const estateFilteredPosts = React.useMemo(() => {
    if (!selectedEstate) return posts;
    if (selectedEstate === 'Huntingdon Terrace') {
      return posts.filter((p: any) => p.estate === 'Huntingdon Terrace' || !p.estate);
    }
    return posts.filter(p => p.estate === selectedEstate);
  }, [posts, selectedEstate]);
  const filteredPosts = estateFilteredPosts.filter(post => post.category === activeCategory);

  const handleSelectEstate = (estateId: string) => {
    try {
      localStorage.setItem('foundit_selected_estate', estateId);
    } catch {}
    setSelectedEstate(estateId);
    setCurrentPage('Home');
  };

  const renderPage = () => {
    if (!selectedEstate) {
      return (
        <EstatesPage 
          onSelectEstate={handleSelectEstate} 
          isAdmin={isAdmin} 
          onAdminLogin={onAdminLogin}
          onAdminLogout={onAdminLogout}
        />
      );
    }
    switch (currentPage) {
      case 'Home':
        return (
          <HomePage
            posts={estateFilteredPosts}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onNavigate={navigate}
            onChangeEstate={() => setSelectedEstate(null)}
            loading={postsLoading}
            isAdmin={isAdmin}
            onAdminLogin={onAdminLogin}
            onAdminLogout={onAdminLogout}
            onDeletePost={deletePost}
            onEditPost={editPost}
            selectedPosts={selectedPosts}
            onTogglePostSelection={togglePostSelection}
            onSelectAllPosts={selectAllPosts}
            onClearSelection={clearSelection}
            onBulkDeletePosts={bulkDeletePosts}
          />
        );
      case 'Lost':
        return (
          <LostPage
            posts={estateFilteredPosts.filter(p => p.category === 'Lost')}
            onNavigate={navigate}
            loading={postsLoading}
            isAdmin={isAdmin}
            onDeletePost={deletePost}
          />
        );
      case 'Found':
        return (
          <FoundPage
            posts={estateFilteredPosts.filter(p => p.category === 'Found')}
            onNavigate={navigate}
            loading={postsLoading}
            isAdmin={isAdmin}
            onDeletePost={deletePost}
          />
        );
      case 'ForSale':
        return (
          <ForSalePage
            posts={estateFilteredPosts.filter(p => p.category === 'For Sale/Give away')}
            onNavigate={navigate}
            loading={postsLoading}
            isAdmin={isAdmin}
            onDeletePost={deletePost}
          />
        );
      case 'Events':
        return (
          <EventsPage
            posts={estateFilteredPosts.filter(p => p.category === 'EVENTS')}
            onNavigate={navigate}
            loading={postsLoading}
            isAdmin={isAdmin}
            onDeletePost={deletePost}
          />
        );
      case 'NewPost':
        return <NewPostPage onCreatePost={handleCreatePost} onNavigate={navigate} />;
      default:
        return (
          <HomePage
            posts={filteredPosts}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onNavigate={navigate}
            loading={postsLoading}
            isAdmin={isAdmin}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={handleAdminLogout}
            onDeletePost={deletePost}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      {renderPage()}
    </ErrorBoundary>
  );
}

export default App;