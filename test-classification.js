/**
 * Test script to verify YouTube classification
 * Run this in the service worker console
 */

// Import the classify function
import { classifyIntent } from './utils/intent.js';

// Test YouTube URLs
const testUrls = [
  'https://www.youtube.com/watch?v=YyepU5ztLf4',
  'https://www.youtube.com/watch?v=LK7-_dgAVQE',
  'https://www.flipkart.com/product/123',
  'https://www.amazon.in/product/456'
];

console.log('Testing URL Classification:');
testUrls.forEach(url => {
  const category = classifyIntent(url);
  console.log(`${url} → ${category}`);
});
