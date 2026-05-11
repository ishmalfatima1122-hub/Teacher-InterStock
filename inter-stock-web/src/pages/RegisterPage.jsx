import { useState } from 'react';
import BackButton from '../components/BackButton';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});

  // ✅ ONLY updates data and clears existing error
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // ✅ ALL validation lives here
  const handleCreateAccount = () => {
    const newErrors = {};

    // Name
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (!/^[A-Za-z][A-Za-z ]*$/.test(formData.name)) {
      newErrors.name =
        'Name must start with a letter and contain letters only';
    }

    // Email
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email address';
    }

    // Phone
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\+92\d{10}$/.test(formData.phone)) {
      newErrors.phone =
        'Phone must start with +92 and contain exactly 10 digits';
    }

    // Password
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    // Confirm Password
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // ✅ Apply all errors at once
    setErrors(newErrors);

    // ✅ HARD STOP if validation fails
    if (Object.keys(newErrors).length !== 0) return;

    // ✅ Success only if ALL validations pass
    alert('Account created successfully');
    console.log('Form Data:', formData);

    setFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-md mx-auto">
        <BackButton to="/" />

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-center mb-6">Create Account</h1>

          {[
            ['name', 'Full Name'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['password', 'Password'],
            ['confirmPassword', 'Confirm Password'],
          ].map(([field, label]) => (
            <div className="mb-4" key={field}>
              <label className="block text-sm font-medium mb-2">{label}</label>
              <input
                type={field.includes('password') ? 'password' : 'text'}
                name={field}
                value={formData[field]}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg ${
                  errors[field] ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors[field] && (
                <p className="text-red-500 text-sm mt-1">
                  {errors[field]}
                </p>
              )}
            </div>
          ))}

          <button
            onClick={handleCreateAccount}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
