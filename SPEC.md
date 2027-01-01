# 饭の餐具 PWA
公开工具，纯浏览器本地处理，不上传。粉丝拖入文件自动层层解压到最终文件并预览。
- 识别: 文件头魔数优先(dzip UA签名/zip PK/7z/rar/tar/gz/mp4/图片/txt/epub), 后缀变体(d/dz/dzi/dzip删p/zi/mp删4等)仅作提示展示, 显示"识别为 X, 原后缀 Y"
- 解压: dzip(UA->PK还原含footer剥离)/zip含WinZip AES/7z含密码/tar/gz; 递归层层剥, 每层进度可视化, 可停层下载
- 分卷: .001/.002或.part1等同批导入自动排序拼接
- 密码库: 预置 fan,yike,1111,yyds,kkzn,lulu,LULU,1234,123,8888,xixi,1212,YuZhe,1314,6666,miao; 用户增删, localStorage; 加密包自动逐个试, 失败弹窗手输并可存入
- 预览: mp4/mov/webm播放器(倍速/全屏), 图片图集滑动缩放, txt(UTF8/GBK识别,字号/夜间/进度), epub章节阅读; 其他下载
- 大文件: 流式/分块, 2G内流畅, 2-5G提示桌面Chrome, 失败明确报错降级建议
- PWA: manifest+SW离线, 可安装; GitHub Pages部署, 相对路径
- UI: 简体中文, 傻瓜化, 移动优先, 拖放区大, 层级进度条, 文件列表卡片
