# 饭の餐具

纯静态本地解压与阅读工具。拖入文件或点击选择文件。所有分卷要同批选齐。每层保留下载按钮，取消“自动解压下一层”可逐层操作。单个包上的暂停按钮在本层完成后生效。超过 12 层需手动继续。清空列表可释放文件链接。

## 部署和测试

将当前目录提交至 GitHub Pages 发布分支，在 Settings → Pages 选择该分支和 /(root)。无需构建。也可将 index.html、assets/、manifest.webmanifest、sw.js、icon.svg 放到任意 HTTPS 子目录，保持相对位置。服务器应为 mjs 提供 JavaScript MIME 类型。不要直接双击 HTML。

本地运行 `python3 -m http.server 8134 --bind 127.0.0.1`，打开 http://127.0.0.1:8134/ 。Node 22+ 运行 `node tests/core.test.mjs`。测试内置 Python zipfile 和参考 pipeline.signatures 产生的配对样本，无需安装依赖。

首次联网访问时 Service Worker 缓存页面及 jsDelivr 依赖。待缓存完成后刷新，再断网复测。CDN 请求失败时页面仍可用，相关解压功能需联网重试。浏览器可能清理缓存。安装入口和 SVG 图标支持取决于浏览器。更新静态资源时递增 sw.js 中的 version 后缀并关闭旧标签页。

## 功能与边界

- 按文件头识别，后缀仅提示。文本及部分容器采用启发式判断。支持 .001、.002、.part1、.part2 等连续数字分片拼接，会检查中间缺卷，无法预知末卷缺失。原生多卷 RAR、跨盘 ZIP 等有独立卷结构的格式不能保证拼接可用。
- DZIP 按无注释 EOCD、中央目录和本地偏移还原 UA 签名，支持带签名的数据描述符和 ZIP64。去除 64 字节尾部，不验证尾部摘要。ZIP 使用 [zip.js](https://github.com/gildas-lormeau/zip.js) 2.7.57 的 BlobReader/BlobWriter，支持 WinZip AES 密码尝试。16 个初始密码可增删，明文保存在当前源 localStorage 中。页面不上传文件或密码，首次加载依赖会联系 CDN，需信任第三方脚本。
- 标准 ustar 按头校验和及偏移切片。GZ 优先用 DecompressionStream。7z、RAR、扩展 TAR 和 GZ 回退使用 [7z-wasm 1.2.0](https://cdn.jsdelivr.net/npm/7z-wasm@1.2.0/) 的模块 Worker，显式定位 7zz.wasm。7z 密码重试依赖引擎错误信息，RAR 仅尝试。
- MP4、MOV、WebM 依赖浏览器解码能力。常见图片支持滑动和缩放。TXT 按 256 KiB 分页，可切换 UTF-8/GBK、字号、夜间模式并查看本页进度。EPUB 按 container.xml、OPF、spine 提取章节纯文本，单章上限 16 MiB，不支持 DRM、复杂排版和插图。
- 分片读取无法消除所有内存开销。ZIP 逐条输出 Blob，GZ 输出完整 Blob。WASM 每次以 1 MiB 读入，但虚拟文件系统仍持有完整输入及输出，密码重试会重新载入。多层结果也会占用存储。未保证 2 GB 内流畅，2–5 GB 建议桌面 Chrome，超大包或失败时使用桌面 7-Zip，DZIP 可先下载还原 ZIP。避免打开不可信压缩包，解压炸弹可能导致页面崩溃。

## 上线前实测

用已知密码与错误密码分别验证 AES ZIP、加密 7z 和 RAR，检查手输与保存；测试真实大文件、手机内存、分卷、中文编码、媒体播放、安装及离线重载。Node 测试不覆盖这些浏览器流程。
