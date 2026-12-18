
module.exports = ({ config }) => {
  const experiments = {
    ...config.experiments,
    baseUrl:
      process.env.DEPLOY_TARGET === "netlify"
        ? undefined
        : "/astralapp_frontend",
  };

  return {
    ...config,
    experiments,
  };
};
