export interface User {
  id: string;
  name: string;
  unitNumber: string;
  phone?: string; // Optional since we're using email for authentication
  email: string; // Required for authentication
  password: string;
  profilePhoto: string;
  authProvider?: 'local' | 'google';
}

export interface Post {
  id: string;
  title: string;
  description: string;
  category: 'Lost' | 'Found' | 'For Sale/Give away' | 'EVENTS';
  estate?: string; // Selected living estate this post belongs to
  image: string;
  image2?: string; // Second image for For Sale/Give away posts
  imagePath?: string; // Firebase Storage path for permanent file storage
  imagePath2?: string; // Firebase Storage path for second image
  price?: number; // Price in RANDS for For Sale/Give away posts
  isNegotiable?: boolean; // Whether price is negotiable for For Sale/Give away posts
  website?: string; // Website URL for For Sale/Give away posts
  socialMedia?: string; // Social media link for For Sale/Give away posts
  datePosted: Date;
  // Contact Information
  contactName: string;
  contactPhone: string;
  contactWhatsApp: string;
  contactEmail?: string; // Optional email field
  unitNumber: string;
  // Event-specific fields
  eventDate?: string; // Event date for EVENTS category
  eventTime?: string; // Event time for EVENTS category
  eventLocation?: string; // Event location for EVENTS category
  eventLink?: string; // Event/meeting link for EVENTS category
  // Admin fields
  isAdminPost?: boolean;
}

export type CreatePostData = Omit<Post, 'id'>;

export interface Estate {
  id: string;
  name: string;
  profileImage?: string; // small avatar for estate
  headerImage?: string;  // large header/hero image for estate
  createdAt?: Date;
  updatedAt?: Date;
}

export type CreateEstateData = Omit<Estate, 'id' | 'createdAt' | 'updatedAt'>;