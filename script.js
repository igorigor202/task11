const chartDom = document.getElementById('main-chart');
const myChart = echarts.init(chartDom);

const defaultLegendSelected = {};
const categoryOrder = ['В программе ЦП', 'В программе ИТ', 'Вне программ ЦП', 'Вне программ ИТ'];
categoryOrder.forEach((cat) => {
  defaultLegendSelected[cat] = true;
});

const periods = [...new Set(data.map((item) => item.period))];
const categories = [...new Set(data.map((item) => item.name))];

categories.sort((a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b));

const programTypes = ['В программе', 'Вне программ'];
const series = categories.map((category) => {
  const categoryData = data.filter((item) => item.name === category);
  const isProgramType = category.includes('В программе');
  const stackGroup = isProgramType ? 'В программе' : 'Вне программ';

  return {
    name: category,
    type: 'bar',
    stack: stackGroup,
    emphasis: {
      focus: 'series',
    },
    barGap: '50%',
    data: periods.map((period) => {
      const item = categoryData.find((item) => item.period === period);
      return item ? item.value : 0;
    }),
    itemStyle: {
      color:
        category === 'В программе ЦП'
          ? 'rgba(86, 185, 242, 1)'
          : category === 'В программе ИТ'
          ? 'rgba(0, 120, 210, 1)'
          : category === 'Вне программ ЦП'
          ? 'rgba(34, 195, 142, 1)'
          : 'rgba(0, 114, 76, 1)',
    },
  };
});

const inProgramTotals = periods.map((period) => {
  const periodData = data.filter(
    (item) => item.period === period && item.name.includes('В программе'),
  );
  return periodData.reduce((sum, item) => sum + item.value, 0);
});

const outProgramTotals = periods.map((period) => {
  const periodData = data.filter(
    (item) => item.period === period && item.name.includes('Вне программ'),
  );
  return periodData.reduce((sum, item) => sum + item.value, 0);
});
const option = {
  title: {
    text: 'Проекты в программах и вне программ',
    subtext: 'Сумма и процентное соотношение проектов, находящихся в программах и вне программ',
    left: 'left',
    top: 5,
    left: 20,
    textStyle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#333',
    },
    subtextStyle: {
      fontSize: 14,
      color: '#666',
    },
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow',
    },
    formatter: function (params) {
      const inProgramParams = params.filter((param) => param.seriesName.includes('В программе'));
      const outProgramParams = params.filter((param) => param.seriesName.includes('Вне программ'));

      let result = `${params[0].axisValue}<br/>`;
      let inProgramSum = 0;
      let outProgramSum = 0;

      if (inProgramParams.length > 0) {
        inProgramParams.forEach((param) => {
          inProgramSum += param.value;
        });
        const inProgramPercent = Math.round((inProgramSum / (inProgramSum + outProgramSum)) * 100);
        result += `<div style="margin-top: 5px;"><strong>В программе:</strong> ${inProgramPercent}% | ${inProgramSum} шт.<br/>`;
        inProgramParams.forEach((param) => {
          result += `${param.marker} ${param.seriesName.replace('В программе ', '')}: ${
            param.value
          } шт.<br/>`;
        });
      }

      if (outProgramParams.length > 0) {
        outProgramParams.forEach((param) => {
          outProgramSum += param.value;
        });
        const outProgramPercent = Math.round(
          (outProgramSum / (inProgramSum + outProgramSum)) * 100,
        );
        result += `<div style="margin-top: 5px;"><strong>Вне программ:</strong> ${outProgramPercent}% | ${outProgramSum} шт.<br/>`;
        outProgramParams.forEach((param) => {
          result += `${param.marker} ${param.seriesName.replace('Вне программ ', '')}: ${
            param.value
          } шт.<br/>`;
        });
      }

      return result;
    },
  },
  legend: {
    data: categories,
    bottom: 0,
    icon: 'circle',
    itemWidth: 10,
    itemHeight: 10,
    textStyle: {
      fontSize: 12,
    },
    selectedMode: true,
    selected: defaultLegendSelected,
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '15%',
    top: '15%',
    containLabel: true,
  },
  xAxis: {
    type: 'category',
    data: periods,
    axisLine: {
      lineStyle: {
        color: '#ccc',
      },
    },
    axisLabel: {
      color: '#999',
      fontSize: 12,
    },
  },
  yAxis: {
    type: 'value',
    max: 1500,
    interval: 300,
    axisLine: {
      show: false,
    },
    axisLabel: {
      color: '#999',
      fontSize: 12,
      formatter: '{value}',
    },
    splitLine: {
      lineStyle: {
        color: '#eee',
        type: 'dashed',
      },
    },
  },
  series: [
    ...series,
    {
      type: 'custom',
      renderItem: function (params, api) {
        const periodIndex = params.dataIndex;
        const period = periods[periodIndex];

        let legendSelected = defaultLegendSelected;
        try {
          if (
            myChart.getOption() &&
            myChart.getOption().legend &&
            myChart.getOption().legend[0].selected
          ) {
            legendSelected = myChart.getOption().legend[0].selected;
          }
        } catch (e) {
          console.log('Используется состояние легенды по умолчанию');
        }

        let visibleTotal = 0;

        if (legendSelected['В программе ЦП']) {
          const cpItem = data.find(
            (item) => item.period === period && item.name === 'В программе ЦП',
          );
          visibleTotal += cpItem ? cpItem.value : 0;
        }

        if (legendSelected['В программе ИТ']) {
          const itItem = data.find(
            (item) => item.period === period && item.name === 'В программе ИТ',
          );
          visibleTotal += itItem ? itItem.value : 0;
        }

        if (visibleTotal === 0) {
          return {
            type: 'text',
            style: { text: '' },
          };
        }
        const point = api.coord([periodIndex, visibleTotal]);
        const barWidth = api.size([0, 0])[0];

        return {
          type: 'text',
          style: {
            text: visibleTotal.toString(),
            textFont: api.font({ fontSize: 14, fontWeight: 'bold' }),
            textFill: '#333',
            textAlign: 'center',
          },
          position: [point[0] - barWidth / 4, point[1] - 15],
        };
      },
      data: inProgramTotals,
      z: 10,
    },
    {
      type: 'custom',
      renderItem: function (params, api) {
        const periodIndex = params.dataIndex;
        const period = periods[periodIndex];

        let legendSelected = defaultLegendSelected;
        try {
          if (
            myChart.getOption() &&
            myChart.getOption().legend &&
            myChart.getOption().legend[0].selected
          ) {
            legendSelected = myChart.getOption().legend[0].selected;
          }
        } catch (e) {
          console.log('Используется состояние легенды по умолчанию');
        }

        let visibleTotal = 0;

        if (legendSelected['Вне программ ЦП']) {
          const cpItem = data.find(
            (item) => item.period === period && item.name === 'Вне программ ЦП',
          );
          visibleTotal += cpItem ? cpItem.value : 0;
        }

        if (legendSelected['Вне программм ИТ'] || legendSelected['Вне программ ИТ']) {
          const itItem = data.find(
            (item) => item.period === period && item.name === 'Вне программ ИТ',
          );
          visibleTotal += itItem ? itItem.value : 0;
        }

        if (visibleTotal === 0) {
          return {
            type: 'text',
            style: { text: '' },
          };
        }
        const point = api.coord([periodIndex, visibleTotal]);
        const barWidth = api.size([0, 0])[0];

        return {
          type: 'text',
          style: {
            text: visibleTotal.toString(),
            textFont: api.font({ fontSize: 14, fontWeight: 'bold' }),
            textFill: '#333',
            textAlign: 'center',
          },
          position: [point[0] + barWidth / 4, point[1] - 15],
        };
      },
      data: outProgramTotals,
      z: 10,
    },
  ],
};

myChart.setOption(option);

window.addEventListener('resize', function () {
  myChart.resize();
});

myChart.on('legendselectchanged', function () {
  setTimeout(() => {
    myChart.setOption({});
  }, 0);
});
