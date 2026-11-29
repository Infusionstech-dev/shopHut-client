'use client';

const ErrorPage = ({ statusCode }) => {
  return (
    <div className="error-container">
      <h1 className="error-title">
        {statusCode ? `Error ${statusCode}` : 'An error occurred'}
      </h1>
      <p className="error-message">
        Oops! Something went wrong. Please try again later.
      </p>
      <div className="bounce-animation">😢</div>
    </div>
  );
};

ErrorPage.getInitialProps = ({ res, err }) => {
  const statusCode = res ? res.statusCode : err ? err.statusCode : 404;
  return { statusCode };
};

export default ErrorPage;
