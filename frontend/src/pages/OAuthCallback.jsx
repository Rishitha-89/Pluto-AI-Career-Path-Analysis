import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const OAuthCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    useEffect(() => {
        const token = searchParams.get('token');
        const user = searchParams.get('user');
        const error = searchParams.get('error');

        if (error) {
            setError('OAuth login failed. Please try again.');
            setTimeout(() => navigate('/'), 3000);
            return;
        }

        if (token && user) {
            try {
                const userData = JSON.parse(decodeURIComponent(user));
                
                // Store token in localStorage
                localStorage.setItem('token', token);
                localStorage.setItem('user', JSON.stringify(userData));

                // Redirect to home
                navigate('/');
            } catch (err) {
                console.error('Error processing OAuth callback:', err);
                setError('Error processing login. Please try again.');
                setTimeout(() => navigate('/'), 3000);
            }
        }
    }, [searchParams, navigate]);

    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
                {error ? (
                    <>
                        <p className="text-red-400 mb-4">{error}</p>
                        <p className="text-gray-400">Redirecting...</p>
                    </>
                ) : (
                    <p className="text-gray-400">Processing login...</p>
                )}
            </div>
        </div>
    );
};

export default OAuthCallback;
