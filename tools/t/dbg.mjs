export default async (a) => {
  return await a.eval(process.env.JS);
};
