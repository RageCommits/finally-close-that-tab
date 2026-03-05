# GitHub Setup Instructions

Follow these steps to create a GitHub repository and upload your code.

## Step 1: Create Repository on GitHub

1. Go to https://github.com
2. Click the **+** icon in top-right → **New repository**
3. Fill in:
   - **Repository name**: `finally-close-that-tab`
   - **Description**: `A Chrome extension that automatically archives idle tabs. No more tab overload.`
   - **Public** (required for Chrome Web Store)
   - ✅ Check "Add a README file" - **UNCHECK THIS** (we already have one)
   - **License**: MIT License
4. Click **Create repository**

## Step 2: Initialize Git in Your Project

Open Terminal and run these commands:

```bash
cd /Users/rageshwari/Documents/finallyCloseThatTab

# Initialize git repository
git init

# Add all files
git add .

# Create first commit
git commit -m "Initial commit - Finally Close That Tab extension"
```

## Step 3: Connect to GitHub

Replace `YOUR_USERNAME` with your actual GitHub username:

```bash
# Add remote repository
git remote add origin https://github.com/YOUR_USERNAME/finally-close-that-tab.git

# Push code to GitHub
git branch -M main
git push -u origin main
```

## Step 4: Verify Upload

1. Go to `https://github.com/YOUR_USERNAME/finally-close-that-tab`
2. You should see all your files listed
3. The README.md should be displayed on the homepage

## Step 5: Get URLs for Chrome Web Store

You'll need these URLs for the store listing:

1. **Repository URL**:
   ```
   https://github.com/YOUR_USERNAME/finally-close-that-tab
   ```

2. **Privacy Policy URL**:
   ```
   https://github.com/YOUR_USERNAME/finally-close-that-tab/blob/main/PRIVACY_POLICY.md
   ```

3. **Support/Issues URL**:
   ```
   https://github.com/YOUR_USERNAME/finally-close-that-tab/issues
   ```

## Troubleshooting

### If you get authentication errors:

GitHub removed password authentication. You need to use a Personal Access Token:

1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Give it a name like "Finally Close That Tab"
4. Select scopes: `repo` (full control)
5. Generate token and SAVE IT SOMEWHERE SAFE
6. When git asks for password, use the token instead

### Alternative: Use GitHub Desktop

If command line is difficult:

1. Download GitHub Desktop: https://desktop.github.com
2. Open it and sign in to GitHub
3. File → Add Local Repository → Select your project folder
4. Publish repository
5. Done!

## Next Steps

After uploading to GitHub:

1. ✅ Your code is now backed up
2. ✅ Privacy policy is publicly accessible
3. ✅ Ready to submit to Chrome Web Store
4. ✅ Users can report issues on GitHub

## Updating Your Repository

When you make changes:

```bash
git add .
git commit -m "Description of changes"
git push
```
