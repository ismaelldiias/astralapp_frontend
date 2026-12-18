module.exports = ({ config }) => {
  const experiments = { ...config.experiments };

  if (process.env.DEPLOY_TARGET === "netlify") {
    delete experiments.baseUrl;
  } else {
    experiments.baseUrl = "/astralapp_frontend";
  }

  return {
    ...config,
    experiments,
  };
};