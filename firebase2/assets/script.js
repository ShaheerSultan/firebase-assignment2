// DOM Elements
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const logoutBtn = document.getElementById('logoutBtn');
const addProductForm = document.getElementById('addProductForm');
const productsContainer = document.getElementById('productsContainer');

// Auth State Listener
auth.onAuthStateChanged(user => {
  if (user) {
    // User is signed in
    console.log('User logged in:', user.email);
    
    // Check user role and redirect accordingly
    checkUserRole(user.uid);
  } else {
    // User is signed out
    console.log('User signed out');
    
    // If not on index page, redirect to login
    if (!window.location.pathname.includes('index.html')) {
      window.location.href = 'index.html';
    }
  }
});

// Check User Role and Redirect
async function checkUserRole(uid) {
  try {
    const userDoc = await db.collection('users').doc(uid).get();
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      const currentPage = window.location.pathname;
      
      if (userData.role === 'admin' && !currentPage.includes('admin.html')) {
        window.location.href = 'admin.html';
      } else if (userData.role === 'user' && !currentPage.includes('user.html')) {
        window.location.href = 'user.html';
      }
      
      // Load products based on role
      loadProducts(userData.role);
    } else {
      console.log('No user data found');
      auth.signOut();
    }
  } catch (error) {
    console.error('Error checking user role:', error);
  }
}

// Login Function
if (loginForm) {
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorElement = document.getElementById('loginError');
    
    // Show loading state
    errorElement.textContent = 'Logging in...';
    errorElement.style.color = '#4285f4';
    
    auth.signInWithEmailAndPassword(email, password)
      .then(cred => {
        // Clear form
        loginForm.reset();
        errorElement.textContent = '';
      })
      .catch(err => {
        errorElement.style.color = '#d32f2f';
        errorElement.textContent = err.message;
      });
  });
}

// Signup Function
if (signupForm) {
  signupForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const role = document.getElementById('signupRole').value;
    const errorElement = document.getElementById('signupError');
    
    // Show loading state
    errorElement.textContent = 'Creating account...';
    errorElement.style.color = '#4285f4';
    
    auth.createUserWithEmailAndPassword(email, password)
      .then(cred => {
        // Add user to Firestore with role
        return db.collection('users').doc(cred.user.uid).set({
          email: email,
          role: role,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      })
      .then(() => {
        // Clear form
        signupForm.reset();
        errorElement.textContent = '';
      })
      .catch(err => {
        errorElement.style.color = '#d32f2f';
        errorElement.textContent = err.message;
      });
  });
}

// Logout Function
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    auth.signOut()
      .then(() => {
        window.location.href = 'index.html';
      })
      .catch(err => {
        console.error('Error signing out:', err);
      });
  });
}

// Add Product Function (Admin Only)
if (addProductForm) {
  addProductForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const name = document.getElementById('productName').value;
    const price = document.getElementById('productPrice').value;
    const description = document.getElementById('productDescription').value;
    const errorElement = document.getElementById('productError');
    
    // Show loading state
    errorElement.textContent = 'Adding product...';
    errorElement.style.color = '#4285f4';
    
    db.collection('products').add({
      name: name,
      price: parseFloat(price),
      description: description,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
      // Clear form
      addProductForm.reset();
      errorElement.textContent = 'Product added successfully!';
      setTimeout(() => {
        errorElement.textContent = '';
      }, 2000);
    })
    .catch(err => {
      errorElement.style.color = '#d32f2f';
      errorElement.textContent = err.message;
    });
  });
}

// Load Products Function
function loadProducts(userRole) {
  if (!productsContainer) return;
  
  // Show loading state
  productsContainer.innerHTML = '<p class="loading">Loading products...</p>';
  
  // Real-time listener for products
  db.collection('products').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    if (snapshot.empty) {
      productsContainer.innerHTML = '<p class="loading">No products found</p>';
      return;
    }
    
    let html = '';
    snapshot.forEach(doc => {
      const product = doc.data();
      html += `
        <div class="product-card" data-id="${doc.id}">
          <h3>${product.name}</h3>
          <p><strong>Price:</strong> $${product.price.toFixed(2)}</p>
          <p>${product.description}</p>
          ${userRole === 'admin' ? `
            <div class="product-actions">
              <button onclick="editProduct('${doc.id}')">Edit</button>
              <button onclick="deleteProduct('${doc.id}')">Delete</button>
            </div>
          ` : ''}
        </div>
      `;
    });
    
    productsContainer.innerHTML = html;
  }, error => {
    console.error('Error loading products:', error);
    productsContainer.innerHTML = `<p class="error-message">Error loading products: ${error.message}</p>`;
  });
}

// Edit Product Function (Admin Only)
function editProduct(productId) {
  const newName = prompt('Enter new product name:');
  if (!newName) return;
  
  const newPrice = prompt('Enter new price:');
  if (!newPrice) return;
  
  const newDescription = prompt('Enter new description:');
  
  db.collection('products').doc(productId).update({
    name: newName,
    price: parseFloat(newPrice),
    description: newDescription
  })
  .then(() => {
    console.log('Product updated successfully');
  })
  .catch(err => {
    console.error('Error updating product:', err);
    alert('Error updating product: ' + err.message);
  });
}

// Delete Product Function (Admin Only)
function deleteProduct(productId) {
  if (confirm('Are you sure you want to delete this product?')) {
    db.collection('products').doc(productId).delete()
      .then(() => {
        console.log('Product deleted successfully');
      })
      .catch(err => {
        console.error('Error deleting product:', err);
        alert('Error deleting product: ' + err.message);
      });
  }
}

// Initialize functions based on page
document.addEventListener('DOMContentLoaded', () => {
  // Check if user is logged in on page load
  auth.onAuthStateChanged(user => {
    if (user && (window.location.pathname.includes('index.html') || window.location.pathname === '/')) {
      checkUserRole(user.uid);
    }
  });
});